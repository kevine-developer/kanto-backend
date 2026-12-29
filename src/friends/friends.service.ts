import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProgressionService } from '../progression/progression.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { NotificationCatalogService } from '../notifications/notification-catalog.service.js';
import { EventNotificationService } from '../notifications/event-notification.service.js';
import { FriendshipStatus } from '../../generated/prisma/client.js';
import {
  buildDiscoverableUserWhere,
  formatPublicHandle,
  NON_ADMIN_USER_WHERE,
} from '../common/utils/user-visibility.util.js';
import { startOfUtcDay } from '../common/utils/date.util.js';

export interface FriendItem {
  userId: string;
  name: string;
  username: string;
  avatar: string | null;
  level: number;
  totalXp: number;
  streakDays: number;
  friendshipId: string;
  hasEncouragedToday: boolean;
  friendsSince: Date;
}

@Injectable()
export class FriendsService {
  private readonly logger = new Logger(FriendsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly progressionService: ProgressionService,
    private readonly notificationsService: NotificationsService,
    private readonly eventNotificationService: EventNotificationService,
    @Optional()
    private readonly notificationCatalogService?: NotificationCatalogService,
  ) {}

  /**
   * Normalise une date à minuit UTC pour les contraintes journalières.
   */
  private getDateOnly(date: Date): Date {
    return startOfUtcDay(date);
  }

  /**
   * Récupère la liste des amis acceptés d'un utilisateur, avec leurs stats et statut d'encouragement journalier.
   */
  async getFriends(userId: string): Promise<FriendItem[]> {
    const today = this.getDateOnly(new Date());

    const friendships = await this.prisma.friendship.findMany({
      where: {
        OR: [{ senderId: userId }, { receiverId: userId }],
        status: FriendshipStatus.ACCEPTED,
        sender: NON_ADMIN_USER_WHERE,
        receiver: NON_ADMIN_USER_WHERE,
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            image: true,
            progress: true,
          },
        },
        receiver: {
          select: {
            id: true,
            name: true,
            image: true,
            progress: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    const friendIds = friendships.map((f) =>
      f.senderId === userId ? f.receiverId : f.senderId,
    );

    // Vérifie en une seule requête les encouragements envoyés aujourd'hui
    const encouragementsToday = await this.prisma.encouragement.findMany({
      where: {
        senderId: userId,
        receiverId: { in: friendIds },
        date: today,
      },
      select: { receiverId: true },
    });

    const encouragedSet = new Set(encouragementsToday.map((e) => e.receiverId));

    return friendships.map((f) => {
      const isSender = f.senderId === userId;
      const friend = isSender ? f.receiver : f.sender;
      const progress = friend.progress;

      return {
        userId: friend.id,
        name: friend.name,
        username: formatPublicHandle(friend.name),
        avatar: friend.image,
        level: progress?.level || 1,
        totalXp: Math.ceil(Number(progress?.totalXp || 0)),
        streakDays: progress?.streakDays || 0,
        friendshipId: f.id,
        hasEncouragedToday: encouragedSet.has(friend.id),
        friendsSince: f.updatedAt,
      };
    });
  }

  /**
   * Récupère les demandes d'amis en attente (reçues et envoyées).
   */
  async getRequests(userId: string) {
    const received = await this.prisma.friendship.findMany({
      where: {
        receiverId: userId,
        status: FriendshipStatus.PENDING,
        sender: NON_ADMIN_USER_WHERE,
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            image: true,
            progress: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const sent = await this.prisma.friendship.findMany({
      where: {
        senderId: userId,
        status: FriendshipStatus.PENDING,
        receiver: NON_ADMIN_USER_WHERE,
      },
      include: {
        receiver: {
          select: {
            id: true,
            name: true,
            image: true,
            progress: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      received: received.map((r) => ({
        id: r.id,
        senderId: r.sender.id,
        name: r.sender.name,
        username: formatPublicHandle(r.sender.name),
        avatar: r.sender.image,
        level: r.sender.progress?.level || 1,
        totalXp: Math.ceil(Number(r.sender.progress?.totalXp || 0)),
        createdAt: r.createdAt,
      })),
      sent: sent.map((s) => ({
        id: s.id,
        receiverId: s.receiver.id,
        name: s.receiver.name,
        username: formatPublicHandle(s.receiver.name),
        avatar: s.receiver.image,
        level: s.receiver.progress?.level || 1,
        totalXp: Math.ceil(Number(s.receiver.progress?.totalXp || 0)),
        createdAt: s.createdAt,
      })),
    };
  }

  /**
   * Renvoie le statut de relation entre l'utilisateur connecté et un autre utilisateur.
   */
  async getFriendshipStatus(
    userId: string,
    targetUserId: string,
  ): Promise<{
    status:
      'NONE' | 'PENDING_SENT' | 'PENDING_RECEIVED' | 'FRIENDS' | 'BLOCKED';
    friendshipId?: string;
  }> {
    if (userId === targetUserId) {
      return { status: 'NONE' };
    }

    const targetUser = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, role: true },
    });
    if (!targetUser || targetUser.role === 'ADMIN') {
      return { status: 'NONE' };
    }

    const friendship = await this.prisma.friendship.findFirst({
      where: {
        OR: [
          { senderId: userId, receiverId: targetUserId },
          { senderId: targetUserId, receiverId: userId },
        ],
      },
    });

    if (!friendship) {
      return { status: 'NONE' };
    }

    if (friendship.status === FriendshipStatus.ACCEPTED) {
      return { status: 'FRIENDS', friendshipId: friendship.id };
    }

    if (friendship.status === FriendshipStatus.BLOCKED) {
      return { status: 'BLOCKED', friendshipId: friendship.id };
    }

    if (friendship.status === FriendshipStatus.PENDING) {
      return {
        status:
          friendship.senderId === userId ? 'PENDING_SENT' : 'PENDING_RECEIVED',
        friendshipId: friendship.id,
      };
    }

    return { status: 'NONE' };
  }

  /**
   * Envoie une demande d'ami.
   * Si l'autre utilisateur a déjà envoyé une demande, l'accepte automatiquement.
   */
  async sendFriendRequest(senderId: string, targetUserId: string) {
    if (senderId === targetUserId) {
      throw new BadRequestException(
        'Vous ne pouvez pas vous ajouter vous-même en ami.',
      );
    }

    const [sender, targetUser] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: senderId },
        select: { name: true },
      }),
      this.prisma.user.findUnique({
        where: { id: targetUserId },
        select: {
          id: true,
          name: true,
          role: true,
          isProfileDiscoverable: true,
          allowFriendRequests: true,
        },
      }),
    ]);

    if (
      !targetUser ||
      targetUser.role === 'ADMIN' ||
      targetUser.isProfileDiscoverable === false
    ) {
      throw new NotFoundException('Utilisateur introuvable.');
    }

    if (targetUser.allowFriendRequests === false) {
      throw new ForbiddenException(
        "Cet utilisateur n'accepte pas les nouvelles demandes d'ami.",
      );
    }

    const existing = await this.prisma.friendship.findFirst({
      where: {
        OR: [
          { senderId, receiverId: targetUserId },
          { senderId: targetUserId, receiverId: senderId },
        ],
      },
    });

    if (existing) {
      if (existing.status === FriendshipStatus.ACCEPTED) {
        throw new ConflictException('Vous êtes déjà amis.');
      }
      if (existing.status === FriendshipStatus.BLOCKED) {
        throw new BadRequestException(
          'Impossible d’envoyer une demande à cet utilisateur.',
        );
      }
      if (
        existing.senderId === senderId &&
        existing.status === FriendshipStatus.PENDING
      ) {
        throw new ConflictException('Une demande d’ami est déjà en attente.');
      }
      // L'autre utilisateur nous avait déjà envoyé une demande : on accepte automatiquement !
      if (
        existing.senderId === targetUserId &&
        existing.status === FriendshipStatus.PENDING
      ) {
        const updated = await this.prisma.friendship.update({
          where: { id: existing.id },
          data: { status: FriendshipStatus.ACCEPTED },
        });

        void this.eventNotificationService
          .dispatchNotificationEvent({
            type: 'FRIEND_REQUEST_ACCEPTED',
            recipientUserId: targetUserId,
            friendUserId: senderId,
            friendName: sender?.name || 'Un membre',
          })
          .catch((err) => {
            this.logger.warn(`Échec dispatch FRIEND_REQUEST_ACCEPTED : ${err}`);
          });

        return {
          success: true,
          status: 'ACCEPTED',
          friendshipId: updated.id,
          message: 'Demande d’ami acceptée ! Vous êtes désormais amis.',
        };
      }
    }

    const created = await this.prisma.friendship.create({
      data: {
        senderId,
        receiverId: targetUserId,
        status: FriendshipStatus.PENDING,
      },
    });

    // Envoi de la notification centralisée de demande d'ami
    void this.eventNotificationService
      .dispatchNotificationEvent({
        type: 'FRIEND_REQUEST_RECEIVED',
        recipientUserId: targetUserId,
        senderUserId: senderId,
        senderName: sender?.name || 'Un membre',
      })
      .catch((err) => {
        this.logger.warn(`Échec dispatch FRIEND_REQUEST_RECEIVED : ${err}`);
      });

    return {
      success: true,
      status: 'PENDING_SENT',
      friendshipId: created.id,
      message: 'Demande d’ami envoyée avec succès.',
    };
  }

  /**
   * Accepte une demande d'ami reçue.
   */
  async acceptFriendRequest(userId: string, friendshipIdOrSenderId: string) {
    const friendship = await this.prisma.friendship.findFirst({
      where: {
        OR: [
          { id: friendshipIdOrSenderId, receiverId: userId },
          { senderId: friendshipIdOrSenderId, receiverId: userId },
        ],
      },
      include: {
        receiver: { select: { name: true } },
      },
    });

    if (!friendship) {
      throw new NotFoundException('Demande d’ami introuvable.');
    }

    if (friendship.status === FriendshipStatus.ACCEPTED) {
      return { success: true, message: 'Vous êtes déjà amis.' };
    }

    const updated = await this.prisma.friendship.update({
      where: { id: friendship.id },
      data: { status: FriendshipStatus.ACCEPTED },
    });

    // Notification centralisée à l'expéditeur de la demande
    void this.eventNotificationService
      .dispatchNotificationEvent({
        type: 'FRIEND_REQUEST_ACCEPTED',
        recipientUserId: friendship.senderId,
        friendUserId: userId,
        friendName: friendship.receiver.name || 'Un membre',
      })
      .catch((err) => {
        this.logger.warn(`Échec dispatch FRIEND_REQUEST_ACCEPTED : ${err}`);
      });

    return {
      success: true,
      friendshipId: updated.id,
      message: 'Demande d’ami acceptée avec succès.',
    };
  }

  /**
   * Refuse une demande d'ami reçue.
   */
  async rejectFriendRequest(userId: string, friendshipIdOrSenderId: string) {
    const friendship = await this.prisma.friendship.findFirst({
      where: {
        OR: [
          { id: friendshipIdOrSenderId, receiverId: userId },
          { senderId: friendshipIdOrSenderId, receiverId: userId },
        ],
      },
    });

    if (!friendship) {
      throw new NotFoundException('Demande d’ami introuvable.');
    }

    await this.prisma.friendship.delete({
      where: { id: friendship.id },
    });

    return { success: true, message: 'Demande d’ami refusée.' };
  }

  /**
   * Annule une demande d'ami envoyée.
   */
  async cancelFriendRequest(senderId: string, targetUserId: string) {
    const friendship = await this.prisma.friendship.findFirst({
      where: {
        OR: [
          {
            senderId,
            receiverId: targetUserId,
            status: FriendshipStatus.PENDING,
          },
          {
            id: targetUserId,
            senderId,
            status: FriendshipStatus.PENDING,
          },
          // Sécurisation : si la demande était dans l'autre sens
          {
            receiverId: senderId,
            senderId: targetUserId,
            status: FriendshipStatus.PENDING,
          },
        ],
      },
    });

    if (!friendship) {
      throw new NotFoundException('Aucune demande d’ami en attente trouvée.');
    }

    await this.prisma.friendship.delete({
      where: { id: friendship.id },
    });

    return { success: true, message: 'Demande d’ami annulée avec succès.' };
  }

  /**
   * Supprime un ami de sa liste (retrait mutuel) ou annule une demande d'ami en attente.
   */
  async removeFriend(userId: string, friendUserId: string) {
    const friendship = await this.prisma.friendship.findFirst({
      where: {
        OR: [
          { senderId: userId, receiverId: friendUserId },
          { senderId: friendUserId, receiverId: userId },
          {
            id: friendUserId,
            OR: [{ senderId: userId }, { receiverId: userId }],
          },
        ],
        status: { in: [FriendshipStatus.ACCEPTED, FriendshipStatus.PENDING] },
      },
    });

    if (!friendship) {
      throw new NotFoundException(
        'Cet utilisateur ne fait pas partie de vos amis.',
      );
    }

    await this.prisma.friendship.delete({
      where: { id: friendship.id },
    });

    return {
      success: true,
      message:
        friendship.status === FriendshipStatus.ACCEPTED
          ? 'Ami retiré de votre liste.'
          : 'Demande d’ami annulée.',
    };
  }

  /**
   * Recherche des utilisateurs par nom ou email avec le statut d'amitié associé.
   */
  async searchUsers(userId: string, query: string, limit = 20) {
    const cleanQuery = query.trim();
    if (!cleanQuery) return [];

    const users = await this.prisma.user.findMany({
      where: {
        id: { not: userId },
        // 🔒 Sécurité & Confidentialité : exclure admins, bannis et profils non découvrables
        // (composition via AND afin de ne pas écraser l'OR métier de recherche)
        AND: [
          buildDiscoverableUserWhere(),
          {
            OR: [
              { name: { contains: cleanQuery, mode: 'insensitive' } },
              { username: { contains: cleanQuery, mode: 'insensitive' } },
              { email: { equals: cleanQuery, mode: 'insensitive' } },
            ],
          },
        ],
      },
      select: {
        id: true,
        name: true,
        image: true,
        progress: true,
      },
      take: Math.min(limit, 50),
    });

    const userIds = users.map((u) => u.id);

    const friendships = await this.prisma.friendship.findMany({
      where: {
        OR: [
          { senderId: userId, receiverId: { in: userIds } },
          { senderId: { in: userIds }, receiverId: userId },
        ],
      },
    });

    const statusMap = new Map<
      string,
      {
        status: 'NONE' | 'PENDING_SENT' | 'PENDING_RECEIVED' | 'FRIENDS';
        friendshipId?: string;
      }
    >();

    for (const f of friendships) {
      const otherId = f.senderId === userId ? f.receiverId : f.senderId;
      if (f.status === FriendshipStatus.ACCEPTED) {
        statusMap.set(otherId, { status: 'FRIENDS', friendshipId: f.id });
      } else if (f.status === FriendshipStatus.PENDING) {
        statusMap.set(otherId, {
          status: f.senderId === userId ? 'PENDING_SENT' : 'PENDING_RECEIVED',
          friendshipId: f.id,
        });
      }
    }

    return users.map((u) => {
      const rel = statusMap.get(u.id) || { status: 'NONE' as const };
      return {
        userId: u.id,
        name: u.name,
        username: formatPublicHandle(u.name),
        avatar: u.image,
        level: u.progress?.level || 1,
        totalXp: Math.ceil(Number(u.progress?.totalXp || 0)),
        friendshipStatus: rel.status,
        friendshipId: rel.friendshipId,
      };
    });
  }

  /**
   * Vérifie si l'utilisateur connecté peut encourager un utilisateur aujourd'hui.
   */
  async canEncourage(
    senderId: string,
    targetUserId: string,
  ): Promise<{ canEncourage: boolean; lastEncouragedAt?: Date }> {
    if (senderId === targetUserId) {
      return { canEncourage: false };
    }

    const today = this.getDateOnly(new Date());

    const existing = await this.prisma.encouragement.findUnique({
      where: {
        senderId_receiverId_date: {
          senderId,
          receiverId: targetUserId,
          date: today,
        },
      },
    });

    if (existing) {
      return { canEncourage: false, lastEncouragedAt: existing.createdAt };
    }

    return { canEncourage: true };
  }

  /**
   * Envoie un encouragement à un utilisateur :
   * - Limité à 1 fois par jour calendaire UTC par paire (sender -> receiver).
   * - Attribue +1 XP à l'encourageur ET +1 XP à l'encouragé via ProgressionService.
   * - Notifie l'encouragé en temps réel in-app.
   */
  async encourageUser(senderId: string, targetUserId: string) {
    if (senderId === targetUserId) {
      throw new BadRequestException(
        'Vous ne pouvez pas vous encourager vous-même.',
      );
    }

    const [sender, targetUser] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: senderId },
        select: { name: true },
      }),
      this.prisma.user.findUnique({
        where: { id: targetUserId },
        select: { id: true, name: true },
      }),
    ]);

    if (!targetUser) {
      throw new NotFoundException('Utilisateur introuvable.');
    }

    const today = this.getDateOnly(new Date());

    // Vérifie l'unicité journalière
    const existing = await this.prisma.encouragement.findUnique({
      where: {
        senderId_receiverId_date: {
          senderId,
          receiverId: targetUserId,
          date: today,
        },
      },
    });

    if (existing) {
      throw new BadRequestException(
        'Vous avez déjà encouragé cet ami aujourd’hui. Revenez demain pour lui envoyer à nouveau de la force !',
      );
    }

    // Enregistrement atomique de l'encouragement du jour
    await this.prisma.encouragement.create({
      data: {
        senderId,
        receiverId: targetUserId,
        date: today,
      },
    });

    // Attribution de +1 XP à l'encourageur (sender)
    const senderProg = await this.progressionService.awardXp(
      senderId,
      1,
      'encouragement_sent',
      `Encouragement envoyé à ${targetUser.name}`,
    );

    // Attribution de +1 XP à l'encouragé (receiver)
    const targetProg = await this.progressionService.awardXp(
      targetUserId,
      1,
      'encouragement_received',
      `Encouragement reçu de ${sender?.name || 'un ami'}`,
    );

    // Notification in-app pour l'encouragé
    const senderDisplayName = sender?.name || 'Un ami';
    const senderDisplayNameMg = sender?.name || 'Namana';
    const tpl = this.notificationCatalogService
      ? await this.notificationCatalogService.resolveTemplate(
          'FRIEND_ENCOURAGEMENT',
          { senderName: senderDisplayName },
        )
      : null;

    if (!this.notificationCatalogService || tpl) {
      void this.notificationsService.createNotification({
        titleMg:
          tpl?.titleMg || `Fankaherezana avy amin’i ${senderDisplayNameMg}`,
        titleFr: tpl?.titleFr || `Encouragement de ${senderDisplayName}`,
        messageMg:
          tpl?.messageMg ||
          `Nandefa fankaherezana ho anao i ${senderDisplayNameMg}. Nahazo +1 XP avy ianareo ho mariky ny fihavanana.`,
        messageFr:
          tpl?.messageFr ||
          `${senderDisplayName} vous encourage aujourd’hui. Vous gagnez chacun +1 XP sous le signe du fihavanana.`,
        category: tpl?.category || 'community',
        badgeText: tpl?.badgeText || '+1 XP',
        badgeType: tpl?.badgeType || 'reward',
        iconName: tpl?.iconName || 'heart',
        iconColor: tpl?.iconColor || '#E05615',
        targetRoute: `kantomg://profile/friendProfile?userId=${senderId}&name=${encodeURIComponent(sender?.name || '')}&action=encourage_back`,
        isBroadcast: false,
        userId: targetUserId,
      });
    }

    this.logger.log(
      `💖 Encouragement: ${senderId} -> ${targetUserId} (+1 XP chacun). Sender XP: ${senderProg.totalXp}, Target XP: ${targetProg.totalXp}`,
    );

    return {
      success: true,
      xpEarned: 1,
      senderTotalXp: senderProg.totalXp,
      senderLevel: senderProg.level,
      message:
        'Encouragement envoyé avec succès ! Vous et votre ami avez chacun reçu +1 XP.',
    };
  }
}
