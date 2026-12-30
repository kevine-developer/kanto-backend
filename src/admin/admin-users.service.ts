import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
  Optional,
} from '@nestjs/common';
import crypto from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { UserRole } from '../../generated/prisma/client.js';
import {
  auth,
  getConfiguredAdminUrl,
  getConfiguredNativeUrl,
} from '../auth/auth.js';
import {
  calculatePagination,
  formatPaginatedResponse,
} from '../common/utils/pagination.util.js';
import { AdminAuditService } from './admin-audit.service.js';
import { EventNotificationService } from '../notifications/event-notification.service.js';
import { maskEmailForLog } from '../common/utils/log-mask.util.js';
import { RedisService } from '../redis/redis.service.js';
import { CACHE_KEYS } from '../common/constants/cache.constant.js';
import { REALTIME_CHANNELS } from '../realtime/realtime.constants.js';

@Injectable()
export class AdminUsersService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AdminUsersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AdminAuditService,
    private readonly eventNotificationService: EventNotificationService,
    @Optional() private readonly redis?: RedisService,
  ) {}

  async onApplicationBootstrap() {
    await this.ensureDefaultAdmin();
  }

  /**
   * Assure la présence initiale d'un administrateur au premier démarrage uniquement :
   * - Ne promeut JAMAIS silencieusement un compte utilisateur existant.
   * - Ne crée aucun nouvel admin s'il en existe déjà au moins un en base.
   * - En production, exige explicitement `AUTO_CREATE_ADMIN=true` pour autoriser la création initiale.
   */
  async ensureDefaultAdmin() {
    const adminEmail = process.env.DEFAULT_ADMIN_EMAIL?.trim();
    if (!adminEmail) {
      return;
    }

    const isProduction = process.env.NODE_ENV === 'production';
    const autoCreateEnabled = process.env.AUTO_CREATE_ADMIN === 'true';

    try {
      const targetUser = await this.prisma.user.findUnique({
        where: { email: adminEmail },
        select: { id: true, email: true, role: true, emailVerified: true },
      });

      if (targetUser) {
        if (targetUser.role === 'ADMIN') {
          this.logger.log(
            `🔐 [Admin] Compte administrateur actif détecté (${maskEmailForLog(targetUser.email)}) avec le rôle ADMIN.`,
          );
        } else {
          this.logger.warn(
            `🛡️ [Admin] Promotion automatique refusée pour ${maskEmailForLog(targetUser.email)} (rôle actuel: ${targetUser.role}). La promotion silencieuse est désactivée.`,
          );
        }
        return;
      }

      if (isProduction && !autoCreateEnabled) {
        this.logger.log(
          'ℹ️ [Admin] Initialisation automatique ignorée en production (AUTO_CREATE_ADMIN != "true").',
        );
        return;
      }

      const existingAdminCount = await this.prisma.user.count({
        where: { role: 'ADMIN' },
      });
      if (existingAdminCount > 0) {
        this.logger.log(
          `ℹ️ [Admin] ${existingAdminCount} compte(s) ADMIN déjà présent(s) — création automatique supplémentaire ignorée pour ${maskEmailForLog(adminEmail)}.`,
        );
        return;
      }

      this.logger.log(
        `🛠️ [Admin] Aucun compte administrateur existant en base. Création initiale pour ${maskEmailForLog(adminEmail)}...`,
      );
      const tempPassword = crypto
        .randomBytes(20)
        .toString('base64url')
        .slice(0, 20);

      const result = await auth.api.createUser({
        body: {
          email: adminEmail,
          password: tempPassword,
          name: 'Admin Kanto',
          role: 'ADMIN',
        },
      });
      if (!result?.user?.id) {
        throw new Error("Better Auth n'a pas retourné d'utilisateur");
      }

      await this.prisma.user.update({
        where: { id: result.user.id },
        data: {
          role: 'ADMIN',
          emailVerified: true,
        },
      });

      this.logger.log(
        `✅ [Admin] Compte administrateur initial créé pour ${maskEmailForLog(adminEmail)}.`,
      );

      // ADMIN_FRONTEND_URL prioritaire via variables d'environnement
      const adminFrontendUrl = getConfiguredAdminUrl();
      await auth.api.requestPasswordReset({
        body: {
          email: adminEmail,
          redirectTo: `${adminFrontendUrl}/reset-password`,
        },
      });

      this.logger.log(
        `📧 [Admin] Email de configuration envoyé avec succès à ${maskEmailForLog(adminEmail)}.`,
      );
    } catch (err: unknown) {
      this.logger.error(
        `❌ [Admin] Erreur lors de l'initialisation de l'administrateur : ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  /**
   * Liste les utilisateurs avec pagination côté serveur, recherche textuelle et filtres.
   */
  async listUsers(
    pageStr?: string,
    limitStr?: string,
    search?: string,
    roleFilter?: string,
    statusFilter?: string,
    tierFilter?: string,
  ) {
    const { page, limit, skip } = calculatePagination({
      page: pageStr,
      limit: limitStr,
    });

    const where: any = {};
    if (search && search.trim()) {
      where.OR = [
        { name: { contains: search.trim(), mode: 'insensitive' } },
        { email: { contains: search.trim(), mode: 'insensitive' } },
        { username: { contains: search.trim(), mode: 'insensitive' } },
      ];
    }

    if (roleFilter && roleFilter !== 'ALL') {
      where.role = roleFilter.toUpperCase();
    }

    if (tierFilter && tierFilter !== 'ALL') {
      where.tier = tierFilter.toUpperCase();
    }

    if (statusFilter === 'BANNED') {
      where.banned = true;
    } else if (statusFilter === 'ACTIVE') {
      where.OR = [{ banned: false }, { banned: null }];
    }

    const [total, users] = await Promise.all([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          username: true,
          email: true,
          emailVerified: true,
          image: true,
          role: true,
          tier: true,
          tierExpiresAt: true,
          banned: true,
          banReason: true,
          banExpires: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              favorites: true,
              likes: true,
              contributions: true,
              quizSets: true,
              reports: true,
            },
          },
        },
      }),
    ]);

    return formatPaginatedResponse(users, total, page, limit);
  }

  /**
   * Récupère la fiche détaillée d'un utilisateur pour l'administration.
   */
  async getUserDetails(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        accounts: {
          select: {
            id: true,
            providerId: true,
            createdAt: true,
          },
        },
        progress: true,
        _count: {
          select: {
            contributions: true,
            contributionVotes: true,
            contributionComments: true,
            quizSets: true,
            favorites: true,
            likes: true,
            badges: true,
            reports: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('Utilisateur introuvable.');
    }

    // Répartition des contributions par statut
    const [pendingContribs, approvedContribs, rejectedContribs] =
      await Promise.all([
        this.prisma.contribution.count({
          where: { userId: id, status: 'PENDING_REVIEW' },
        }),
        this.prisma.contribution.count({
          where: { userId: id, status: 'APPROVED' },
        }),
        this.prisma.contribution.count({
          where: { userId: id, status: 'REJECTED' },
        }),
      ]);

    // Signalements visant les contenus créés par cet utilisateur (résilient si schéma en cours de migration)
    let reportsAgainstUser: Array<{
      id: string;
      reason: any;
      description: string | null;
      resolved: boolean;
      createdAt: Date;
    }> = [];
    try {
      reportsAgainstUser = await this.prisma.contentReport.findMany({
        where: {
          OR: [
            { contribution: { userId: id } },
            { comment: { userId: id } },
            { quizSet: { authorId: id } },
          ],
        },
        take: 10,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          reason: true,
          description: true,
          resolved: true,
          createdAt: true,
        },
      });
    } catch (err: unknown) {
      this.logger.warn(
        `[AdminUsers] Impossible de charger les signalements pour l'utilisateur ${id}: ${String(err)}`,
      );
    }

    return {
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        emailVerified: user.emailVerified,
        image: user.image,
        role: user.role,
        tier: user.tier,
        tierExpiresAt: user.tierExpiresAt,
        termsAcceptedAt: user.termsAcceptedAt,
        termsVersion: user.termsVersion,
        banned: Boolean(user.banned),
        banReason: user.banReason,
        banExpires: user.banExpires,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      accounts: user.accounts,
      progress: user.progress,
      metrics: {
        counts: user._count,
        contributions: {
          pending: pendingContribs,
          approved: approvedContribs,
          rejected: rejectedContribs,
          total: user._count.contributions,
        },
      },
      reportsAgainstUser,
    };
  }

  /**
   * Met à jour le rôle d'un utilisateur.
   *
   * Protections :
   * - Un admin ne peut pas modifier son propre rôle (risque d'auto-lock-out)
   * - Impossible de rétrograder le dernier administrateur (protection contre la perte d'accès)
   */
  async updateRole(id: string, role: string, requestingUserId: string) {
    const normalizedRole = role?.toUpperCase();
    if (
      !['ADMIN', 'MODERATOR', 'CONTRIBUTOR', 'USER'].includes(normalizedRole)
    ) {
      throw new BadRequestException(
        'Rôle invalide. Valeurs acceptées : ADMIN, MODERATOR, CONTRIBUTOR, USER',
      );
    }

    if (id === requestingUserId) {
      throw new ForbiddenException(
        'Vous ne pouvez pas modifier votre propre rôle.',
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, role: true, tier: true },
    });
    if (!user) {
      throw new NotFoundException('Utilisateur introuvable.');
    }

    if (user.role === 'ADMIN' && normalizedRole !== 'ADMIN') {
      const adminCount = await this.prisma.user.count({
        where: { role: 'ADMIN' },
      });
      if (adminCount <= 1) {
        throw new ForbiddenException(
          'Impossible de rétrograder le dernier administrateur. Promouvez d’abord un autre compte.',
        );
      }
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: { role: normalizedRole as UserRole },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        tier: true,
      },
    });

    await Promise.all([
      this.redis
        ?.del?.(`${CACHE_KEYS.USER_STATUS_PREFIX}${id}`)
        ?.catch(() => {}),
      this.redis
        ?.delByPattern?.(CACHE_KEYS.LEADERBOARD_PATTERN)
        ?.catch(() => {}),
      this.redis
        ?.publish?.(REALTIME_CHANNELS.USER_PROFILE, {
          userId: id,
          user: updated,
          source: 'admin.updateRole',
          timestamp: Date.now(),
        })
        ?.catch(() => {}),
    ]);

    this.logger.log(
      `🔑 [Admin] Rôle de ${updated.email} mis à jour : ${user.role} → ${normalizedRole} (par admin ${requestingUserId})`,
    );

    await this.auditService.logAction({
      userId: requestingUserId,
      action: 'USER_ROLE_CHANGED',
      targetType: 'USER',
      targetId: id,
      targetLabel: updated.email,
      reason: `Rôle modifié : ${user.role} → ${normalizedRole}`,
      details: { previousRole: user.role, newRole: normalizedRole },
    });

    return {
      message: `Rôle mis à jour en ${normalizedRole} pour ${updated.email}`,
      user: updated,
    };
  }

  /**
   * Met à jour le tier d'un utilisateur (ex: FREE -> VIP pour désactiver les publicités).
   * Gère la durée (durationDays), le calcul d'expiration (tierExpiresAt), les prolongations
   * et déclenche les notifications et emails transactionnels via EventNotificationService.
   */
  async updateTier(
    id: string,
    tier: string,
    requestingUserId: string,
    durationDays?: number,
    reason?: string,
  ) {
    const normalizedTier = tier?.toUpperCase();
    if (!['FREE', 'PREMIUM', 'VIP'].includes(normalizedTier)) {
      throw new BadRequestException(
        'Tier invalide. Valeurs acceptées : FREE, PREMIUM, VIP',
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        tier: true,
        tierExpiresAt: true,
      },
    });
    if (!user) {
      throw new NotFoundException('Utilisateur introuvable.');
    }

    const now = new Date();
    let newExpiresAt: Date | null = null;
    let eventType:
      'USER_VIP_GRANTED' | 'USER_VIP_EXTENDED' | 'USER_VIP_REVOKED' | null =
      null;
    let isExtension = false;

    if (normalizedTier === 'VIP' || normalizedTier === 'PREMIUM') {
      if (durationDays && durationDays > 0) {
        // Prolongation si déjà VIP avec expiration future
        if (
          user.tier === normalizedTier &&
          user.tierExpiresAt &&
          user.tierExpiresAt > now
        ) {
          isExtension = true;
          eventType = 'USER_VIP_EXTENDED';
          newExpiresAt = new Date(
            user.tierExpiresAt.getTime() + durationDays * 24 * 60 * 60 * 1000,
          );
        } else {
          eventType = 'USER_VIP_GRANTED';
          newExpiresAt = new Date(
            now.getTime() + durationDays * 24 * 60 * 60 * 1000,
          );
        }
      } else {
        // Accès permanent (sans date d'expiration)
        eventType = 'USER_VIP_GRANTED';
        newExpiresAt = null;
      }
    } else {
      // Retour à FREE (retrait ou expiration manuelle)
      newExpiresAt = null;
      if (user.tier === 'VIP' || user.tier === 'PREMIUM') {
        eventType = 'USER_VIP_REVOKED';
      }
    }

    let updated;
    try {
      updated = await this.prisma.user.update({
        where: { id },
        data: {
          tier: normalizedTier as any,
          tierExpiresAt: newExpiresAt,
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          tier: true,
          tierExpiresAt: true,
        },
      });
    } catch (err) {
      this.logger.error(
        `❌ Erreur lors de la mise à jour du statut tier (${normalizedTier}) pour l'utilisateur ${id}:`,
        err,
      );
      throw new BadRequestException(
        `Impossible d'attribuer le statut ${normalizedTier}. La valeur doit être migrée dans l'enum PostgreSQL SubscriptionTier.`,
      );
    }

    const isNoAds = normalizedTier === 'VIP' || normalizedTier === 'PREMIUM';
    await Promise.all([
      this.redis
        ?.del?.(`${CACHE_KEYS.USER_STATUS_PREFIX}${id}`)
        ?.catch(() => {}),
      this.redis
        ?.publish?.(REALTIME_CHANNELS.USER_PROFILE, {
          userId: id,
          user: updated,
          source: 'admin.updateTier',
          timestamp: Date.now(),
        })
        ?.catch(() => {}),
    ]);
    this.logger.log(
      `👑 [Admin] Statut de ${updated.email} mis à jour : ${user.tier} → ${normalizedTier} (Publicités désactivées: ${isNoAds}, Expire le: ${newExpiresAt?.toISOString() || 'Permanent'}) par admin ${requestingUserId}`,
    );

    // Enregistrement dans le journal d'audit
    await this.auditService.logAction({
      userId: requestingUserId,
      action: isExtension ? 'USER_TIER_EXTENDED' : 'USER_TIER_CHANGED',
      targetType: 'USER',
      targetId: id,
      targetLabel: user.name || user.email,
      reason:
        reason ||
        (isExtension
          ? `Prolongation VIP de ${durationDays} jours`
          : isNoAds
            ? `Attribution statut ${normalizedTier} (${durationDays ? `${durationDays} jours` : 'Permanent'})`
            : 'Rétablissement du compte standard FREE'),
      details: {
        previousTier: user.tier,
        newTier: normalizedTier,
        durationDays: durationDays || null,
        expiresAt: newExpiresAt?.toISOString() || null,
        adsDisabled: isNoAds,
      },
    });

    // Déclenchement de l'événement de notification centralisé
    if (eventType) {
      void (async () => {
        try {
          if (eventType === 'USER_VIP_EXTENDED') {
            await this.eventNotificationService.dispatchNotificationEvent({
              type: 'USER_VIP_EXTENDED',
              recipientUserId: id,
              addedDays: durationDays!,
              newExpiresAt: newExpiresAt!,
              adminId: requestingUserId,
            });
          } else if (eventType === 'USER_VIP_GRANTED') {
            await this.eventNotificationService.dispatchNotificationEvent({
              type: 'USER_VIP_GRANTED',
              recipientUserId: id,
              durationDays,
              expiresAt: newExpiresAt,
              adminId: requestingUserId,
            });
          } else if (eventType === 'USER_VIP_REVOKED') {
            await this.eventNotificationService.dispatchNotificationEvent({
              type: 'USER_VIP_REVOKED',
              recipientUserId: id,
              reason,
              adminId: requestingUserId,
            });
          }
        } catch (notifErr) {
          this.logger.warn(
            `⚠️ [AdminUsers] Échec dispatch notification VIP pour ${id} : ${notifErr}`,
          );
        }
      })();
    }

    return {
      success: true,
      message: `Statut de ${updated.name || updated.email} mis à jour vers ${normalizedTier}.${
        isNoAds
          ? ` Les publicités sont désactivées sur son application mobile (${newExpiresAt ? `jusqu'au ${newExpiresAt.toLocaleDateString('fr-FR')}` : 'Accès permanent'}).`
          : ' Les publicités standard sont actives.'
      }`,
      user: updated,
    };
  }

  /**
   * Suspend ou bannit un utilisateur avec motif obligatoire.
   */
  async banUser(
    id: string,
    reason: string,
    banExpires: string | undefined | null,
    requestingUserId: string,
  ) {
    if (id === requestingUserId) {
      throw new ForbiddenException(
        'Vous ne pouvez pas suspendre votre propre compte administrateur.',
      );
    }

    if (!reason || !reason.trim()) {
      throw new BadRequestException(
        'Un motif de suspension clair est obligatoire.',
      );
    }

    const targetUser = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true, role: true },
    });
    if (!targetUser) {
      throw new NotFoundException('Utilisateur introuvable.');
    }

    if (targetUser.role === 'ADMIN') {
      throw new ForbiddenException(
        'Impossible de suspendre directement un compte administrateur. Modifiez d’abord son rôle.',
      );
    }

    const expiresDate = banExpires ? new Date(banExpires) : null;

    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        banned: true,
        banReason: reason.trim(),
        banExpires: expiresDate,
      },
      select: {
        id: true,
        name: true,
        email: true,
        banned: true,
        banReason: true,
        banExpires: true,
      },
    });

    // Révocation immédiate de toutes les sessions et refresh tokens OAuth de l'utilisateur banni
    await this.prisma.session.deleteMany({
      where: { userId: id },
    });
    if (this.prisma.oAuthRefreshToken?.updateMany) {
      await this.prisma.oAuthRefreshToken.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    await this.redis
      ?.del(`${CACHE_KEYS.USER_STATUS_PREFIX}${id}`)
      .catch(() => {});

    this.logger.warn(
      `🚫 [Admin] Compte ${targetUser.email} suspendu par ${requestingUserId}. Motif : ${reason}`,
    );

    await this.auditService.logAction({
      userId: requestingUserId,
      action: 'USER_BANNED',
      targetType: 'USER',
      targetId: id,
      targetLabel: targetUser.email,
      reason: reason.trim(),
      details: { banExpires: expiresDate?.toISOString() || null },
    });

    // Envoi de la notification et de l'e-mail de suspension
    void this.eventNotificationService
      .dispatchNotificationEvent({
        type: 'USER_BANNED',
        recipientUserId: id,
        reason: reason.trim(),
        banExpires: expiresDate,
        adminId: requestingUserId,
      })
      .catch((err) => {
        this.logger.warn(`Échec dispatch USER_BANNED pour ${id} : ${err}`);
      });

    return {
      success: true,
      message: `Le compte ${targetUser.email} a été suspendu avec succès.`,
      user: updated,
    };
  }

  /**
   * Réactive un compte utilisateur suspendu.
   */
  async unbanUser(id: string, requestingUserId: string) {
    const targetUser = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true, banned: true },
    });
    if (!targetUser) {
      throw new NotFoundException('Utilisateur introuvable.');
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        banned: false,
        banReason: null,
        banExpires: null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        banned: true,
      },
    });

    await this.redis
      ?.del(`${CACHE_KEYS.USER_STATUS_PREFIX}${id}`)
      .catch(() => {});

    this.logger.log(
      `✅ [Admin] Compte ${targetUser.email} réactivé par ${requestingUserId}.`,
    );

    await this.auditService.logAction({
      userId: requestingUserId,
      action: 'USER_UNBANNED',
      targetType: 'USER',
      targetId: id,
      targetLabel: targetUser.email,
      reason: 'Réactivation manuelle du compte utilisateur',
    });

    // Envoi de la notification et de l'e-mail de réactivation
    void this.eventNotificationService
      .dispatchNotificationEvent({
        type: 'USER_UNBANNED',
        recipientUserId: id,
        adminId: requestingUserId,
      })
      .catch((err) => {
        this.logger.warn(`Échec dispatch USER_UNBANNED pour ${id} : ${err}`);
      });

    return {
      success: true,
      message: `Le compte ${targetUser.email} a été réactivé avec succès.`,
      user: updated,
    };
  }

  /**
   * Supprime définitivement un compte utilisateur (Conformité RGPD / Stores).
   */
  async deleteUser(id: string, requestingUserId: string) {
    if (id === requestingUserId) {
      throw new ForbiddenException(
        'Vous ne pouvez pas supprimer votre propre compte depuis ce panneau.',
      );
    }

    const targetUser = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, role: true },
    });
    if (!targetUser) {
      throw new NotFoundException('Utilisateur introuvable.');
    }

    if (targetUser.role === 'ADMIN') {
      const adminCount = await this.prisma.user.count({
        where: { role: 'ADMIN' },
      });
      if (adminCount <= 1) {
        throw new ForbiddenException(
          'Impossible de supprimer le dernier compte administrateur.',
        );
      }
    }

    await this.prisma.user.delete({
      where: { id },
    });

    await this.redis
      ?.del(`${CACHE_KEYS.USER_STATUS_PREFIX}${id}`)
      .catch(() => {});

    this.logger.warn(
      `🗑️ [Admin] Compte ${targetUser.email} (${id}) définitivement supprimé par ${requestingUserId}.`,
    );

    await this.auditService.logAction({
      userId: requestingUserId,
      action: 'USER_DELETED',
      targetType: 'USER',
      targetId: id,
      targetLabel: targetUser.email,
      reason:
        'Suppression définitive du compte utilisateur (RGPD / modération)',
    });

    return {
      success: true,
      message: `Compte ${targetUser.email} supprimé avec succès.`,
    };
  }

  /**
   * Déclenche l'envoi d'un email de réinitialisation de mot de passe pour un utilisateur.
   */
  async resetUserPassword(id: string, requestingUserId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true, role: true },
    });
    if (!user) {
      throw new NotFoundException('Utilisateur introuvable');
    }

    const adminFrontendUrl = getConfiguredAdminUrl();
    const nativeAppUrl = getConfiguredNativeUrl();

    // Aiguillage strict : un utilisateur mobile natif ne doit JAMAIS recevoir de lien vers l'admin
    const effectiveRedirectUrl =
      user.role === 'ADMIN'
        ? `${adminFrontendUrl}/reset-password`
        : `${nativeAppUrl}/reset-password`;

    await auth.api.requestPasswordReset({
      body: {
        email: user.email,
        redirectTo: effectiveRedirectUrl,
      },
    });

    this.logger.log(
      `🔑 [Admin] Réinitialisation de mot de passe déclenchée pour ${user.email} (par admin ${requestingUserId})`,
    );

    await this.auditService.logAction({
      userId: requestingUserId,
      action: 'USER_PASSWORD_RESET_TRIGGERED',
      targetType: 'USER',
      targetId: id,
      targetLabel: user.email,
      reason: 'Envoi d’un email de réinitialisation de mot de passe',
    });

    return {
      success: true,
      message: `Email de réinitialisation envoyé à ${user.email}`,
    };
  }
}
