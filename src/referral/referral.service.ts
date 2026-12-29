import { randomInt } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProgressionService } from '../progression/progression.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { ReferralStatus } from '../../generated/prisma/client.js';
import {
  calculateLevelFromXp,
  calculateLevelTransitionCoins,
  DEFAULT_COINS_ECONOMY_CONFIG,
  type CoinsEconomyConfig,
} from '../progression/progression.constants.js';
import {
  AdminReferralQueryDto,
  UpdateReferralConfigDto,
} from './dto/referral.dto.js';

// Alphabet lisible sans caractères confus (pas de 0/O, 1/I/L)
const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const REFERRAL_CODE_REGEX = /^[A-Z0-9_-]{3,20}$/;

interface PendingReferralNotification {
  userId: string;
  idempotencyKey: string;
  titleMg: string;
  titleFr: string;
  messageMg: string;
  messageFr: string;
  category?: string;
  badgeText?: string;
  badgeType?: string;
  iconName?: string;
  iconColor?: string;
  targetRoute?: string;
}

interface PendingProgressionEvent {
  userId: string;
  totalXp: number;
  level: number;
  previousLevel: number;
  xpDelta: number;
  streakDays: number;
  additionalCoins: number;
  source: string;
}

interface CreditedRewardResult extends PendingProgressionEvent {
  coins: number;
}

export interface UserReferralStats {
  code: string;
  shareUrl: string;
  clicksCount: number;
  totalInvited: number;
  totalPending: number;
  totalCompleted: number;
  totalXpEarned: number;
  totalCoinsEarned: number;
  maxRewardsLimit: number;
  rewardsRemaining: number;
  config: {
    referrerXp: number;
    referrerCoins: number;
    refereeXp: number;
    refereeCoins: number;
    isEnabled: boolean;
  };
  referrals: {
    id: string;
    refereeName: string;
    refereeAvatar: string | null;
    status: ReferralStatus;
    createdAt: Date;
    completedAt: Date | null;
    xpEarned: number;
    coinsEarned: number;
  }[];
  myReferral?: {
    id: string;
    referrerName: string;
    referrerAvatar: string | null;
    code: string;
    status: ReferralStatus;
    refereeXpAwarded: number;
    refereeCoinsAwarded: number;
    createdAt: Date;
    completedAt: Date | null;
  } | null;
  canClaimReferral: boolean;
}

@Injectable()
export class ReferralService {
  private readonly logger = new Logger(ReferralService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly progressionService: ProgressionService,
    private readonly notificationsService: NotificationsService,
  ) {}

  /**
   * Masque l'identité du filleul pour respecter la vie privée (RGPD).
   * Ex: "Jean Dupont" -> "Jean D.", "@jeandupont" -> "@jean***"
   */
  private formatMaskedName(
    name?: string | null,
    username?: string | null,
  ): string {
    if (username && username.trim()) {
      const u = username.trim().replace(/^@/, '');
      if (u.length <= 3) return `@${u}`;
      return `@${u.slice(0, 3)}***`;
    }
    if (name && name.trim()) {
      const parts = name.trim().split(/\s+/);
      if (parts.length === 1) return parts[0];
      const firstName = parts[0];
      const lastInitial = parts[parts.length - 1].charAt(0).toUpperCase();
      return `${firstName} ${lastInitial}.`;
    }
    return 'Membre Kanto';
  }

  /**
   * Génère un code de parrainage aléatoire cryptographiquement sûr et mnémonique.
   */
  private generateRandomCode(prefix = 'KANTO'): string {
    let randomPart = '';
    for (let i = 0; i < 5; i++) {
      const idx = randomInt(0, CODE_ALPHABET.length);
      randomPart += CODE_ALPHABET.charAt(idx);
    }
    return `${prefix}-${randomPart}`;
  }

  private async getSafeCoinsConfig(): Promise<CoinsEconomyConfig> {
    try {
      if (typeof this.progressionService?.getCoinsEconomyConfig === 'function') {
        const cfg = await this.progressionService.getCoinsEconomyConfig();
        if (cfg) return cfg;
      }
    } catch (err) {
      this.logger.debug(
        `[Referral] Configuration Vola indisponible, utilisation des valeurs par défaut : ${err}`,
      );
    }
    return DEFAULT_COINS_ECONOMY_CONFIG;
  }

  /**
   * Crédite atomiquement XP, niveau, Vola et historique XpTransaction DANS la même transaction Prisma.
   * Évite les transactions imbriquées hors contexte, les deadlocks et les rollbacks incohérents.
   */
  private async creditUserRewardInTx(
    tx: any,
    params: {
      userId: string;
      xpAmount: number;
      coinsAmount: number;
      source: string;
      description: string;
      coinsConfig: CoinsEconomyConfig;
    },
  ): Promise<CreditedRewardResult | null> {
    const safeXp = Number.isFinite(Number(params.xpAmount))
      ? Math.max(0, Math.ceil(Number(params.xpAmount)))
      : 0;
    const safeCoins = Number.isFinite(Number(params.coinsAmount))
      ? Math.max(0, Math.floor(Number(params.coinsAmount)))
      : 0;

    if (safeXp === 0 && safeCoins === 0) {
      return null;
    }

    const existing = await tx.userProgress.findUnique({
      where: { userId: params.userId },
    });

    let previousLevel = 0;
    let totalXp = safeXp;
    let level = calculateLevelFromXp(totalXp);
    let coins = safeCoins;
    let streakDays = 0;
    let levelUpCoins = 0;

    if (!existing) {
      levelUpCoins = calculateLevelTransitionCoins(0, level, params.coinsConfig);
      coins = safeCoins + levelUpCoins;

      try {
        const created = await tx.userProgress.create({
          data: {
            userId: params.userId,
            totalXp: safeXp,
            level,
            coins,
            streakDays: 0,
          },
        });
        if (created) {
          totalXp = Math.ceil(Number(created.totalXp ?? totalXp));
          level = typeof created.level === 'number' ? created.level : level;
          coins = Math.floor(Number(created.coins ?? coins));
          streakDays = typeof created.streakDays === 'number' ? created.streakDays : 0;
        }
      } catch (err: any) {
        if (err?.code !== 'P2002') throw err;
        const concurrent = await tx.userProgress.findUnique({
          where: { userId: params.userId },
        });
        const prevXp = Number(concurrent?.totalXp ?? 0);
        previousLevel =
          typeof concurrent?.level === 'number'
            ? concurrent.level
            : calculateLevelFromXp(prevXp);
        const projectedXp = Math.ceil(prevXp + safeXp);
        level = calculateLevelFromXp(projectedXp);
        levelUpCoins = calculateLevelTransitionCoins(
          previousLevel,
          level,
          params.coinsConfig,
        );
        const totalCoinsToAdd = safeCoins + levelUpCoins;
        const updated = await tx.userProgress.update({
          where: { userId: params.userId },
          data: {
            ...(safeXp > 0 ? { totalXp: { increment: safeXp } } : {}),
            ...(level !== previousLevel ? { level } : {}),
            ...(totalCoinsToAdd > 0
              ? { coins: { increment: totalCoinsToAdd } }
              : {}),
          },
        });
        totalXp = Math.ceil(Number(updated?.totalXp ?? projectedXp));
        level = typeof updated?.level === 'number' ? updated.level : level;
        coins = Math.floor(
          Number(
            updated?.coins ??
              Number(concurrent?.coins ?? 0) + totalCoinsToAdd,
          ),
        );
        streakDays =
          typeof updated?.streakDays === 'number'
            ? updated.streakDays
            : Number(concurrent?.streakDays ?? 0);
      }
    } else {
      const prevXp = Number(existing.totalXp ?? 0);
      previousLevel =
        typeof existing.level === 'number'
          ? existing.level
          : calculateLevelFromXp(prevXp);
      const projectedXp = Math.ceil(prevXp + safeXp);
      level = calculateLevelFromXp(projectedXp);
      levelUpCoins = calculateLevelTransitionCoins(
        previousLevel,
        level,
        params.coinsConfig,
      );
      const totalCoinsToAdd = safeCoins + levelUpCoins;

      const updated = await tx.userProgress.update({
        where: { userId: params.userId },
        data: {
          ...(safeXp > 0 ? { totalXp: { increment: safeXp } } : {}),
          ...(level !== previousLevel ? { level } : {}),
          ...(totalCoinsToAdd > 0
            ? { coins: { increment: totalCoinsToAdd } }
            : {}),
        },
      });
      totalXp = Math.ceil(Number(updated?.totalXp ?? projectedXp));
      level = typeof updated?.level === 'number' ? updated.level : level;
      coins = Math.floor(
        Number(updated?.coins ?? Number(existing.coins ?? 0) + totalCoinsToAdd),
      );
      streakDays =
        typeof updated?.streakDays === 'number'
          ? updated.streakDays
          : Number(existing.streakDays ?? 0);
    }

    if (safeXp > 0) {
      await tx.xpTransaction.create({
        data: {
          userId: params.userId,
          amount: safeXp,
          source: params.source,
          description: params.description,
        },
      });
    }

    return {
      userId: params.userId,
      totalXp,
      level,
      coins,
      streakDays,
      previousLevel,
      xpDelta: safeXp,
      additionalCoins: levelUpCoins,
      source: params.source,
    };
  }

  /**
   * Publie les effets de bord (leaderboard temps réel, level-up et notifications de parrainage)
   * STRICTEMENT après le commit réussi de la transaction DB.
   */
  private async dispatchPostCommitSideEffects(
    progressEvents: PendingProgressionEvent[],
    notifications: PendingReferralNotification[],
  ): Promise<void> {
    for (const evt of progressEvents) {
      try {
        if (
          typeof this.progressionService?.notifyProgressionAwarded === 'function'
        ) {
          await this.progressionService.notifyProgressionAwarded(evt);
        }
      } catch (err) {
        this.logger.warn(
          `[Referral] Échec non bloquant de notification progression pour ${evt.userId} : ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    for (const notif of notifications) {
      await this.sendReferralNotificationSafe(notif);
    }
  }

  /**
   * Récupère la configuration globale active du programme de parrainage.
   * Crée la configuration par défaut en base si elle n'existe pas encore.
   */
  async getOrCreateConfig() {
    let config = await this.prisma.referralConfig.findUnique({
      where: { id: 'default' },
    });

    if (!config) {
      config = await this.prisma.referralConfig.create({
        data: {
          id: 'default',
          isEnabled: true,
          referrerXp: 250,
          referrerCoins: 50,
          refereeXp: 100,
          refereeCoins: 20,
          maxRewardsPerReferrer: 20,
          requireFirstActivity: true,
          welcomeMessageMg:
            'Tonga soa eto amin’ny Kanto MG ! Nomenao tamby manokana ianao noho ny fidiranao tamin’ny alalan’ny fanasana.',
          welcomeMessageFr:
            'Bienvenue sur Kanto MG ! Vous avez reçu des récompenses exclusives grâce à votre invitation.',
        },
      });
    }

    return config;
  }

  /**
   * Récupère ou génère le code personnel unique d'un utilisateur (protégé contre les courses P2002).
   */
  private async getOrCreateUserCodeWithMeta(
    userId: string,
  ): Promise<{ code: string; clicksCount: number }> {
    const existing = await this.prisma.referralCode.findUnique({
      where: { userId },
    });

    if (existing) {
      return { code: existing.code, clicksCount: existing.clicksCount || 0 };
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, username: true },
    });

    let prefix = 'KANTO';
    if (user?.username) {
      const cleanUsername = user.username
        .replace(/[^A-Za-z0-9]/g, '')
        .toUpperCase()
        .slice(0, 6);
      if (cleanUsername.length >= 3) {
        prefix = cleanUsername;
      }
    }

    for (let createAttempt = 0; createAttempt < 5; createAttempt++) {
      let code = '';
      let isUnique = false;
      let attempts = 0;

      while (!isUnique && attempts < 10) {
        code = this.generateRandomCode(prefix);
        const conflict = await this.prisma.referralCode.findUnique({
          where: { code },
        });
        if (!conflict) {
          isUnique = true;
        }
        attempts++;
      }

      if (!isUnique) {
        code = `KANTO-${Date.now().toString(36).toUpperCase().slice(-5)}`;
      }

      try {
        const created = await this.prisma.referralCode.create({
          data: {
            userId,
            code,
          },
        });
        return { code: created.code, clicksCount: created.clicksCount || 0 };
      } catch (err: any) {
        if (err?.code === 'P2002') {
          const concurrent = await this.prisma.referralCode.findUnique({
            where: { userId },
          });
          if (concurrent) {
            return {
              code: concurrent.code,
              clicksCount: concurrent.clicksCount || 0,
            };
          }
          // Collision sur le champ `code` : retenter une génération unique
          continue;
        }
        throw err;
      }
    }

    throw new ConflictException(
      'Impossible de générer un code de parrainage unique. Veuillez réessayer.',
    );
  }

  /**
   * Récupère ou génère le code personnel unique d'un utilisateur.
   */
  async getOrCreateUserCode(userId: string): Promise<string> {
    const meta = await this.getOrCreateUserCodeWithMeta(userId);
    return meta.code;
  }

  /**
   * Récupère les statistiques de parrainage complètes de l'utilisateur connecté.
   */
  async getUserReferralStats(userId: string): Promise<UserReferralStats> {
    const [config, codeMeta, referralsRecord, myReferralRecord] =
      await Promise.all([
        this.getOrCreateConfig(),
        this.getOrCreateUserCodeWithMeta(userId),
        this.prisma.referral.findMany({
          where: { referrerId: userId },
          include: {
            referee: {
              select: {
                name: true,
                username: true,
                image: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        }),
        this.prisma.referral.findUnique({
          where: { refereeId: userId },
          include: {
            referrer: {
              select: {
                id: true,
                name: true,
                username: true,
                image: true,
              },
            },
          },
        }),
      ]);

    const userCode = codeMeta.code;
    const clicksCount = codeMeta.clicksCount;

    // Déclencheur B : Si le parrainage reçu est en attente, tenter une activation automatique dès consultation
    if (
      myReferralRecord &&
      myReferralRecord.status === ReferralStatus.PENDING
    ) {
      try {
        const userProgress = await this.prisma.userProgress.findUnique({
          where: { userId },
          select: { totalXp: true },
        });
        if (userProgress && userProgress.totalXp > 0) {
          const compResult = await this.completeReferral(userId);
          if (compResult.completed) {
            myReferralRecord.status = ReferralStatus.COMPLETED;
            myReferralRecord.refereeXpAwarded = compResult.refereeXp;
            myReferralRecord.refereeCoinsAwarded = compResult.refereeCoins;
          }
        }
      } catch (err) {
        this.logger.debug(
          `Échec activation parrainage au chargement des stats pour ${userId} : ${err}`,
        );
      }
    }
    const totalInvited = referralsRecord.length;
    const totalPending = referralsRecord.filter(
      (r) => r.status === ReferralStatus.PENDING,
    ).length;
    const completedReferrals = referralsRecord.filter(
      (r) => r.status === ReferralStatus.COMPLETED,
    );
    const totalCompleted = completedReferrals.length;

    const totalXpEarned = completedReferrals.reduce(
      (acc, cur) => acc + (cur.referrerXpAwarded || 0),
      0,
    );
    const totalCoinsEarned = completedReferrals.reduce(
      (acc, cur) => acc + (cur.referrerCoinsAwarded || 0),
      0,
    );

    const maxRewards = config.maxRewardsPerReferrer || 20;
    const rewardsRemaining = Math.max(0, maxRewards - totalCompleted);

    const baseUrl =
      process.env.PUBLIC_APP_URL || 'https://app-kanto.gastsar.fr';
    const shareUrl = `${baseUrl}/invite/${userCode}`;

    return {
      code: userCode,
      shareUrl,
      clicksCount,
      totalInvited,
      totalPending,
      totalCompleted,
      totalXpEarned,
      totalCoinsEarned,
      maxRewardsLimit: maxRewards,
      rewardsRemaining,
      config: {
        referrerXp: config.referrerXp,
        referrerCoins: config.referrerCoins,
        refereeXp: config.refereeXp,
        refereeCoins: config.refereeCoins,
        isEnabled: config.isEnabled,
      },
      referrals: referralsRecord.map((r) => ({
        id: r.id,
        refereeName: this.formatMaskedName(
          r.referee?.name,
          r.referee?.username,
        ),
        refereeAvatar: r.referee?.image || null,
        status: r.status,
        createdAt: r.createdAt,
        completedAt: r.completedAt,
        xpEarned: r.referrerXpAwarded,
        coinsEarned: r.referrerCoinsAwarded,
      })),
      myReferral: myReferralRecord
        ? {
            id: myReferralRecord.id,
            referrerName: this.formatMaskedName(
              myReferralRecord.referrer?.name,
              myReferralRecord.referrer?.username,
            ),
            referrerAvatar: myReferralRecord.referrer?.image || null,
            code: myReferralRecord.code,
            status: myReferralRecord.status,
            refereeXpAwarded: myReferralRecord.refereeXpAwarded,
            refereeCoinsAwarded: myReferralRecord.refereeCoinsAwarded,
            createdAt: myReferralRecord.createdAt,
            completedAt: myReferralRecord.completedAt,
          }
        : null,
      canClaimReferral: !myReferralRecord,
    };
  }

  /**
   * Enregistre un clic sur un lien de parrainage (anonyme et idempotent).
   */
  async trackClick(
    code: string,
  ): Promise<{ success: boolean; clicksCount: number }> {
    if (!code) return { success: false, clicksCount: 0 };
    const normalized = code.trim().toUpperCase();
    if (!REFERRAL_CODE_REGEX.test(normalized)) {
      return { success: false, clicksCount: 0 };
    }

    const referralCode = await this.prisma.referralCode.findUnique({
      where: { code: normalized },
    });

    if (!referralCode || !referralCode.isActive) {
      return { success: false, clicksCount: 0 };
    }

    const updated = await this.prisma.referralCode.update({
      where: { id: referralCode.id },
      data: { clicksCount: { increment: 1 } },
      select: { clicksCount: true },
    });

    return { success: true, clicksCount: updated.clicksCount };
  }

  /**
   * Détecte si la création d'un parrainage introduirait un cycle ou un parrainage réciproque
   * (direct ou indirect dans la chaîne de parrainage).
   *
   * Dans Kanto MG, chaque utilisateur a au plus un seul parrain (refereeId est unique).
   * Un cycle est créé si et seulement si candidateRefereeId est déjà un ancêtre de candidateReferrerId
   * (c'est-à-dire candidateRefereeId parraine déjà candidateReferrerId, directement ou à travers une chaîne).
   *
   * @param candidateReferrerId L'utilisateur qui parraine (propriétaire du code)
   * @param candidateRefereeId L'utilisateur qui saisit le code (filleul candidat)
   * @param tx Instance de transaction Prisma
   * @returns true si un cycle ou parrainage croisé est détecté, false sinon
   */
  async detectReferralCycle(
    candidateReferrerId: string,
    candidateRefereeId: string,
    tx: any = this.prisma,
  ): Promise<boolean> {
    // 1. Auto-parrainage trivial
    if (candidateReferrerId === candidateRefereeId) {
      return true;
    }

    // 2. Vérification directe du parrainage réciproque (A parraine B, puis B tente de parrainer A)
    // Utilise findFirst pour une performance maximale et la rétrocompatibilité des mocks
    const directReciprocal = await tx.referral.findFirst({
      where: {
        referrerId: candidateRefereeId,
        refereeId: candidateReferrerId,
        status: { notIn: [ReferralStatus.REJECTED, ReferralStatus.EXPIRED] },
      },
    });

    if (directReciprocal) {
      this.logger.warn(
        `[Referral Anti-Fraud] Parrainage réciproque direct détecté : ${candidateRefereeId} a déjà parrainé ${candidateReferrerId}`,
      );
      return true;
    }

    // 3. Remontée itérative de la chaîne des ancêtres de candidateReferrerId (cycles indirects de longueur >= 2)
    // Exemple : A -> B -> C -> A (C tente de parrainer A alors que A a parrainé B et B a parrainé C)
    let currentUserId: string | null = candidateReferrerId;
    const visited = new Set<string>([candidateRefereeId]);
    const MAX_DEPTH = 50;
    let depth = 0;

    while (currentUserId && depth < MAX_DEPTH) {
      depth++;

      const parentReferral = await tx.referral.findUnique({
        where: { refereeId: currentUserId },
        select: {
          referrerId: true,
          status: true,
        },
      });

      if (
        !parentReferral ||
        parentReferral.status === ReferralStatus.REJECTED ||
        parentReferral.status === ReferralStatus.EXPIRED
      ) {
        break;
      }

      const parentReferrerId = parentReferral.referrerId;

      if (visited.has(parentReferrerId)) {
        this.logger.warn(
          `[Referral Anti-Fraud] Cycle de parrainage indirect détecté à la profondeur ${depth} : ` +
            `candidateReferrerId=${candidateReferrerId}, candidateRefereeId=${candidateRefereeId}, boucle sur=${parentReferrerId}`,
        );
        return true;
      }

      visited.add(parentReferrerId);
      currentUserId = parentReferrerId;
    }

    return false;
  }

  /**
   * Envoie une notification sécurisée, tracée et idempotente liée au parrainage.
   * Respecte le principe de source de vérité :
   * - Ne bloque jamais la transaction métier sous-jacente.
   * - Vérifie l'état du compte (utilisateur actif et non banni).
   * - Utilise une clé d'idempotence déterministe pour écarter tout doublon push ou in-app.
   */
  async sendReferralNotificationSafe(params: {
    userId: string;
    idempotencyKey: string;
    titleMg: string;
    titleFr: string;
    messageMg: string;
    messageFr: string;
    category?: string;
    badgeText?: string;
    badgeType?: string;
    iconName?: string;
    iconColor?: string;
    targetRoute?: string;
  }): Promise<boolean> {
    try {
      // 1. Vérification du compte destinataire (actif et non banni)
      const targetUser = await this.prisma.user.findUnique({
        where: { id: params.userId },
        select: { id: true, banned: true },
      });

      if (!targetUser || targetUser.banned) {
        this.logger.debug(
          `[Referral Notification] Destinataire ${params.userId} introuvable ou banni, notification ignorée.`,
        );
        return false;
      }

      // 2. Création de la notification via le service centralisé avec idempotence
      await this.notificationsService.createNotification({
        userId: params.userId,
        titleMg: params.titleMg,
        titleFr: params.titleFr,
        messageMg: params.messageMg,
        messageFr: params.messageFr,
        category: params.category || 'reward',
        badgeText: params.badgeText || 'Fanasana',
        badgeType: params.badgeType || 'reward',
        iconName: params.iconName || 'gift-outline',
        iconColor: params.iconColor || '#C58B38',
        targetRoute: params.targetRoute || '/(screens)/profile/referral',
        isBroadcast: false,
        idempotencyKey: params.idempotencyKey,
      });

      return true;
    } catch (err) {
      // Résilience absolue : un échec d'infrastructure de notification (push ou Redis)
      // ne doit jamais compromettre l'intégrité du parrainage ou des récompenses déjà accordées.
      this.logger.warn(
        `[Referral Notification] Échec non bloquant pour ${params.userId} (${params.idempotencyKey}) : ${err instanceof Error ? err.message : String(err)}`,
      );
      return false;
    }
  }

  /**
   * Associe un code de parrainage au compte du filleul (exclusivement depuis Paramètres -> Parrainage).
   * Atomique (XP, niveau, Vola et XpTransaction dans la même transaction), anti-cycles et idempotent.
   */
  async claimReferral(
    refereeId: string,
    rawCode: string,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<{
    success: boolean;
    status: ReferralStatus;
    referrerName: string;
    refereeXpAwarded: number;
    refereeCoinsAwarded: number;
    message: string;
    progress?: { totalXp: number; level: number; coins: number };
  }> {
    const config = await this.getOrCreateConfig();
    if (!config.isEnabled) {
      throw new BadRequestException(
        'Le programme de parrainage est temporairement suspendu.',
      );
    }

    const normalizedCode = rawCode?.trim().toUpperCase();
    if (!normalizedCode || !REFERRAL_CODE_REGEX.test(normalizedCode)) {
      throw new BadRequestException('Format de code de parrainage invalide.');
    }

    const coinsConfig = await this.getSafeCoinsConfig();

    try {
      const claimResult = await this.prisma.$transaction(async (tx) => {
        const pendingNotifications: PendingReferralNotification[] = [];
        const progressEvents: PendingProgressionEvent[] = [];

        // 1. Trouver le code de parrainage
        const referralCode = await tx.referralCode.findUnique({
          where: { code: normalizedCode },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                username: true,
                banned: true,
              },
            },
          },
        });

        if (
          !referralCode ||
          !referralCode.isActive ||
          referralCode.user?.banned
        ) {
          throw new NotFoundException(
            'Code de parrainage invalide, inactif ou inexistant.',
          );
        }

        const referrerId = referralCode.userId;

        // 2. Contrôle anti-auto-parrainage strict
        if (referrerId === refereeId) {
          throw new BadRequestException(
            'Vous ne pouvez pas utiliser votre propre code de parrainage.',
          );
        }

        // 2b. Vérifier que le compte filleul existe et n'est pas suspendu/banni
        const refereeUser = await tx.user.findUnique({
          where: { id: refereeId },
          select: { id: true, banned: true },
        });
        if (!refereeUser || refereeUser.banned) {
          throw new BadRequestException(
            'Votre compte ne permet pas d’utiliser un code de parrainage actuellement.',
          );
        }

        // 3. Vérifier si le filleul a déjà été parrainé
        const existingReferral = await tx.referral.findUnique({
          where: { refereeId },
          include: {
            referrer: {
              select: {
                id: true,
                name: true,
                username: true,
              },
            },
          },
        });

        if (existingReferral) {
          if (
            existingReferral.status === ReferralStatus.REJECTED ||
            existingReferral.status === ReferralStatus.EXPIRED
          ) {
            throw new ConflictException(
              'Ce compte ne peut plus bénéficier d’un code de parrainage.',
            );
          }

          // Idempotence & Résilience : Si le même code est soumis à nouveau
          if (
            existingReferral.code === normalizedCode &&
            existingReferral.referrerId === referrerId
          ) {
            const configRefereeXp = Number(config.refereeXp) || 0;
            const configRefereeCoins = Number(config.refereeCoins) || 0;
            const currentRefereeXp =
              Number(existingReferral.refereeXpAwarded) || 0;
            const currentRefereeCoins =
              Number(existingReferral.refereeCoinsAwarded) || 0;

            const xpToAward =
              currentRefereeXp === 0 && configRefereeXp > 0
                ? configRefereeXp
                : 0;
            const coinsToAward =
              currentRefereeCoins === 0 && configRefereeCoins > 0
                ? configRefereeCoins
                : 0;

            let updatedProgress: CreditedRewardResult | null = null;

            if (xpToAward > 0 || coinsToAward > 0) {
              updatedProgress = await this.creditUserRewardInTx(tx, {
                userId: refereeId,
                xpAmount: xpToAward,
                coinsAmount: coinsToAward,
                source: `welcome_referral_reward:${existingReferral.id}`,
                description: `Bonus de bienvenue parrainage Kanto MG (code: ${normalizedCode})`,
                coinsConfig,
              });
              if (updatedProgress) {
                progressEvents.push(updatedProgress);
              }

              // Toujours enregistrer les deux compteurs dès attribution pour empêcher tout double crédit
              await tx.referral.update({
                where: { id: existingReferral.id },
                data: {
                  refereeXpAwarded: currentRefereeXp + xpToAward,
                  refereeCoinsAwarded: currentRefereeCoins + coinsToAward,
                },
              });
            }

            const finalRefereeXp = currentRefereeXp + xpToAward;
            const finalRefereeCoins = currentRefereeCoins + coinsToAward;

            const snapshotProgress = updatedProgress
              ? {
                  totalXp: updatedProgress.totalXp,
                  level: updatedProgress.level,
                  coins: updatedProgress.coins,
                }
              : undefined;

            if (existingReferral.status === ReferralStatus.COMPLETED) {
              return {
                success: true,
                status: ReferralStatus.COMPLETED,
                referrerName: this.formatMaskedName(
                  existingReferral.referrer?.name,
                  existingReferral.referrer?.username,
                ),
                refereeXpAwarded: finalRefereeXp,
                refereeCoinsAwarded: finalRefereeCoins,
                message: 'Votre parrainage est déjà validé et actif.',
                progress: snapshotProgress,
                pendingNotifications,
                progressEvents,
              };
            }

            if (!config.requireFirstActivity) {
              const completionResult = await this.executeCompleteReferral(
                refereeId,
                tx,
                config,
                coinsConfig,
              );
              pendingNotifications.push(
                ...completionResult.pendingNotifications,
              );
              progressEvents.push(...completionResult.progressEvents);

              return {
                success: true,
                status: ReferralStatus.COMPLETED,
                referrerName: this.formatMaskedName(
                  existingReferral.referrer?.name,
                  existingReferral.referrer?.username,
                ),
                refereeXpAwarded: completionResult.refereeXp,
                refereeCoinsAwarded: completionResult.refereeCoins,
                message: 'Parrainage validé avec succès !',
                progress: completionResult.refereeProgress ?? snapshotProgress,
                pendingNotifications,
                progressEvents,
              };
            }

            return {
              success: true,
              status: ReferralStatus.PENDING,
              referrerName: this.formatMaskedName(
                existingReferral.referrer?.name,
                existingReferral.referrer?.username,
              ),
              refereeXpAwarded: finalRefereeXp,
              refereeCoinsAwarded: finalRefereeCoins,
              message:
                'Votre code de parrainage est déjà associé à votre compte.',
              progress: snapshotProgress,
              pendingNotifications,
              progressEvents,
            };
          }

          // Tentative de changer de parrain ou d'utiliser un code différent
          throw new ConflictException(
            'Ce compte a déjà bénéficié d’un code de parrainage.',
          );
        }

        // 4. Contrôle anti-fraude exhaustif : parrainages réciproques et cycles indirects
        const hasCycle = await this.detectReferralCycle(
          referrerId,
          refereeId,
          tx,
        );

        if (hasCycle) {
          throw new BadRequestException(
            'Opération non autorisée : parrainage réciproque ou circulaire détecté.',
          );
        }

        // 5. Création de l'enregistrement de parrainage (statut PENDING)
        const referral = await tx.referral.create({
          data: {
            referrerId,
            refereeId,
            code: normalizedCode,
            status: ReferralStatus.PENDING,
            ipAddress: ipAddress || null,
            userAgent: userAgent || null,
          },
        });

        this.logger.log(
          `[Referral] Nouveau parrainage créé : ${refereeId} parrainé par ${referrerId} (code: ${normalizedCode})`,
        );

        // 6. Attribution atomique du bonus de bienvenue au filleul
        const refereeXp = Math.max(0, Math.ceil(Number(config.refereeXp) || 0));
        const refereeCoins = Math.max(
          0,
          Math.floor(Number(config.refereeCoins) || 0),
        );

        let refereeRewardResult: CreditedRewardResult | null = null;
        if (refereeXp > 0 || refereeCoins > 0) {
          refereeRewardResult = await this.creditUserRewardInTx(tx, {
            userId: refereeId,
            xpAmount: refereeXp,
            coinsAmount: refereeCoins,
            source: `welcome_referral_reward:${referral.id}`,
            description: `Bonus de bienvenue parrainage Kanto MG (code: ${normalizedCode})`,
            coinsConfig,
          });
          if (refereeRewardResult) {
            progressEvents.push(refereeRewardResult);
          }
        }

        await tx.referral.update({
          where: { id: referral.id },
          data: {
            refereeXpAwarded: refereeXp,
            refereeCoinsAwarded: refereeCoins,
          },
        });

        const refereeProgress = refereeRewardResult
          ? {
              totalXp: refereeRewardResult.totalXp,
              level: refereeRewardResult.level,
              coins: refereeRewardResult.coins,
            }
          : undefined;

        // Si la configuration n'exige pas d'activité préalable, validation immédiate du parrain également
        if (!config.requireFirstActivity) {
          const completionResult = await this.executeCompleteReferral(
            refereeId,
            tx,
            config,
            coinsConfig,
          );
          pendingNotifications.push(...completionResult.pendingNotifications);
          progressEvents.push(...completionResult.progressEvents);

          return {
            success: true,
            status: ReferralStatus.COMPLETED,
            referrerName: this.formatMaskedName(
              referralCode.user.name,
              referralCode.user.username,
            ),
            refereeXpAwarded: completionResult.refereeXp,
            refereeCoinsAwarded: completionResult.refereeCoins,
            message:
              'Parrainage validé avec succès ! Vos récompenses ont été créditées.',
            progress: completionResult.refereeProgress ?? refereeProgress,
            pendingNotifications,
            progressEvents,
          };
        }

        // Notifications différées après commit
        pendingNotifications.push({
          userId: referrerId,
          idempotencyKey: `referral_claimed_referrer:${referral.id}`,
          titleMg: 'Mpiara-dia vaovao tonga soa ! 🤝',
          titleFr: 'Un nouveau filleul a rejoint Kanto MG ! 🤝',
          messageMg: `Nampiasa ny kaodinao ny namana iray. Hahazo ny tamby manokana (+${config.referrerXp} XP sy +${config.referrerCoins} Vola) ianao raha vao manomboka ny lalao voalohany izy.`,
          messageFr: `Un utilisateur a rejoint Kanto MG grâce à votre code de parrainage. Vos récompenses (+${config.referrerXp} XP et +${config.referrerCoins} Vola) seront créditées dès sa première activité validée.`,
          category: 'community',
          badgeText: 'Fanasana',
          badgeType: 'new',
          iconName: 'people-outline',
          iconColor: '#4A6741',
          targetRoute: '/(screens)/profile/referral',
        });

        const nextStepMg = config.requireFirstActivity
          ? " Mandraisa anjara amin'ny lalao voalohany mba hanamafisana ny kaontinao."
          : '';
        const nextStepFr = config.requireFirstActivity
          ? ' Complétez votre premier quiz pour valider définitivement votre profil parrainé.'
          : '';

        pendingNotifications.push({
          userId: refereeId,
          idempotencyKey: `referral_claimed_referee:${referral.id}`,
          titleMg: 'Tonga soa eto amin’ny Kanto MG ! 🎁',
          titleFr: 'Bienvenue sur Kanto MG ! 🎁',
          messageMg: `${config.welcomeMessageMg || 'Nomenao tamby manokana ianao noho ny fidiranao tamin’ny alalan’ny fanasana.'} (+${refereeXp} XP sy +${refereeCoins} Vola voaray).${nextStepMg}`,
          messageFr: `${config.welcomeMessageFr || 'Bienvenue sur Kanto MG ! Vous avez reçu des récompenses exclusives grâce à votre invitation.'} (+${refereeXp} XP et +${refereeCoins} Vola crédités).${nextStepFr}`,
          category: 'reward',
          badgeText: `+${refereeXp} XP`,
          badgeType: 'reward',
          iconName: 'gift-outline',
          iconColor: '#C58B38',
          targetRoute: '/(screens)/profile/referral',
        });

        return {
          success: true,
          status: ReferralStatus.PENDING,
          referrerName: this.formatMaskedName(
            referralCode.user.name,
            referralCode.user.username,
          ),
          refereeXpAwarded: refereeXp,
          refereeCoinsAwarded: refereeCoins,
          message: `Bienvenue sur Kanto MG ! Votre bonus de bienvenue (+${refereeXp} XP et +${refereeCoins} Vola) a été crédité.`,
          progress: refereeProgress,
          pendingNotifications,
          progressEvents,
        };
      });

      // Post-commit strict : leaderboard, level-up et notifications métier
      await this.dispatchPostCommitSideEffects(
        claimResult.progressEvents,
        claimResult.pendingNotifications,
      );

      return {
        success: claimResult.success,
        status: claimResult.status,
        referrerName: claimResult.referrerName,
        refereeXpAwarded: claimResult.refereeXpAwarded,
        refereeCoinsAwarded: claimResult.refereeCoinsAwarded,
        message: claimResult.message,
        ...(claimResult.progress ? { progress: claimResult.progress } : {}),
      };
    } catch (error: any) {
      if (error?.code === 'P2002') {
        throw new ConflictException(
          'Ce compte a déjà bénéficié d’un code de parrainage.',
        );
      }
      throw error;
    }
  }

  /**
   * Logique interne de finalisation du parrainage et de distribution atomique des récompenses.
   * Collecte les effets de bord (leaderboard & notifications) pour exécution post-commit.
   */
  private async executeCompleteReferral(
    refereeId: string,
    tx: any,
    cachedConfig?: any,
    cachedCoinsConfig?: CoinsEconomyConfig,
  ): Promise<{
    completed: boolean;
    referrerXp: number;
    referrerCoins: number;
    refereeXp: number;
    refereeCoins: number;
    refereeProgress?: { totalXp: number; level: number; coins: number };
    pendingNotifications: PendingReferralNotification[];
    progressEvents: PendingProgressionEvent[];
  }> {
    const config = cachedConfig || (await this.getOrCreateConfig());
    const coinsConfig = cachedCoinsConfig || (await this.getSafeCoinsConfig());
    const pendingNotifications: PendingReferralNotification[] = [];
    const progressEvents: PendingProgressionEvent[] = [];

    // 1. Verrouillage du parrainage en attente
    const referral = await tx.referral.findUnique({
      where: { refereeId },
      include: {
        referrer: { select: { id: true, name: true, pushToken: true } },
        referee: { select: { id: true, name: true } },
      },
    });

    if (!referral) {
      return {
        completed: false,
        referrerXp: 0,
        referrerCoins: 0,
        refereeXp: 0,
        refereeCoins: 0,
        pendingNotifications,
        progressEvents,
      };
    }

    // Si déjà complété, idempotence absolue
    if (referral.status === ReferralStatus.COMPLETED) {
      return {
        completed: true,
        referrerXp: Number(referral.referrerXpAwarded) || 0,
        referrerCoins: Number(referral.referrerCoinsAwarded) || 0,
        refereeXp: Number(referral.refereeXpAwarded) || 0,
        refereeCoins: Number(referral.refereeCoinsAwarded) || 0,
        pendingNotifications,
        progressEvents,
      };
    }

    if (referral.status !== ReferralStatus.PENDING) {
      return {
        completed: false,
        referrerXp: 0,
        referrerCoins: 0,
        refereeXp: 0,
        refereeCoins: 0,
        pendingNotifications,
        progressEvents,
      };
    }

    const referrerId = referral.referrerId;

    // 2. Vérification du plafond de récompenses du parrain
    const completedCount = await tx.referral.count({
      where: {
        referrerId,
        status: ReferralStatus.COMPLETED,
        referrerXpAwarded: { gt: 0 },
      },
    });

    const canRewardReferrer = completedCount < config.maxRewardsPerReferrer;

    const referrerXpAward = canRewardReferrer
      ? Math.max(0, Math.ceil(Number(config.referrerXp) || 0))
      : 0;
    const referrerCoinsAward = canRewardReferrer
      ? Math.max(0, Math.floor(Number(config.referrerCoins) || 0))
      : 0;
    const configRefereeXp = Math.max(
      0,
      Math.ceil(Number(config.refereeXp) || 0),
    );
    const configRefereeCoins = Math.max(
      0,
      Math.floor(Number(config.refereeCoins) || 0),
    );

    // 3. Attribution atomique des récompenses au parrain (si éligible)
    if (canRewardReferrer && (referrerXpAward > 0 || referrerCoinsAward > 0)) {
      const referrerReward = await this.creditUserRewardInTx(tx, {
        userId: referrerId,
        xpAmount: referrerXpAward,
        coinsAmount: referrerCoinsAward,
        source: `referral_reward:${referral.id}`,
        description: `Récompense parrainage — Nouveau membre parrainé`,
        coinsConfig,
      });
      if (referrerReward) {
        progressEvents.push(referrerReward);
      }
    }

    // 4. Attribution atomique au filleul des seuls montants non encore crédités
    const currentRefereeXp = Number(referral.refereeXpAwarded) || 0;
    const currentRefereeCoins = Number(referral.refereeCoinsAwarded) || 0;
    const refereeXpToAward =
      currentRefereeXp === 0 && configRefereeXp > 0 ? configRefereeXp : 0;
    const refereeCoinsToAward =
      currentRefereeCoins === 0 && configRefereeCoins > 0
        ? configRefereeCoins
        : 0;

    let refereeProgress:
      | { totalXp: number; level: number; coins: number }
      | undefined;

    if (refereeXpToAward > 0 || refereeCoinsToAward > 0) {
      const refereeReward = await this.creditUserRewardInTx(tx, {
        userId: refereeId,
        xpAmount: refereeXpToAward,
        coinsAmount: refereeCoinsToAward,
        source: `welcome_referral_reward:${referral.id}`,
        description: `Bonus de bienvenue parrainage Kanto MG`,
        coinsConfig,
      });
      if (refereeReward) {
        progressEvents.push(refereeReward);
        refereeProgress = {
          totalXp: refereeReward.totalXp,
          level: refereeReward.level,
          coins: refereeReward.coins,
        };
      }
    }

    const finalRefereeXp = currentRefereeXp + refereeXpToAward;
    const finalRefereeCoins = currentRefereeCoins + refereeCoinsToAward;

    // 5. Mise à jour atomique de l'état du parrainage
    await tx.referral.update({
      where: { id: referral.id },
      data: {
        status: ReferralStatus.COMPLETED,
        completedAt: new Date(),
        referrerXpAwarded: referrerXpAward,
        referrerCoinsAwarded: referrerCoinsAward,
        refereeXpAwarded: finalRefereeXp,
        refereeCoinsAwarded: finalRefereeCoins,
      },
    });

    this.logger.log(
      `[Referral] Parrainage validé avec succès : filleul ${refereeId}, parrain ${referrerId} (+${referrerXpAward} XP, +${referrerCoinsAward} Vola)`,
    );

    // 6. Préparation des notifications (émises STRICTEMENT après commit)
    if (canRewardReferrer && referrerXpAward > 0) {
      pendingNotifications.push({
        userId: referrerId,
        idempotencyKey: `referral_completed_referrer:${referral.id}`,
        titleMg: 'Mpiara-dia vaovao tonga soa !',
        titleFr: 'Nouveau filleul validé !',
        messageMg: `Niditra tao amin'ny Kanto MG ny namanao. Nahazo +${referrerXpAward} XP sy +${referrerCoinsAward} Vola ianao !`,
        messageFr: `Votre proche a rejoint Kanto MG ! Vous venez de recevoir +${referrerXpAward} XP et +${referrerCoinsAward} Vola.`,
        category: 'reward',
        badgeText: `+${referrerXpAward} XP`,
        badgeType: 'reward',
        iconName: 'gift-outline',
        iconColor: '#C58B38',
        targetRoute: '/(screens)/profile/referral',
      });
    } else if (!canRewardReferrer) {
      pendingNotifications.push({
        userId: referrerId,
        idempotencyKey: `referral_completed_max_reached_referrer:${referral.id}`,
        titleMg: 'Parrainage voamarina !',
        titleFr: 'Parrainage validé !',
        messageMg: `Voamarina ny fidiran'ny namanao. Efa tratranao ny fetra ambony indrindra amin'ny valisoa (${config.maxRewardsPerReferrer} fanasana), misaotra anao mampiroborobo an'i Kanto MG !`,
        messageFr: `Votre filleul a validé son compte. Vous avez atteint le plafond maximal de récompenses (${config.maxRewardsPerReferrer} parrainages récompensés). Merci pour votre engagement au sein de Kanto MG !`,
        category: 'community',
        badgeText: 'Fihavanana',
        badgeType: 'info',
        iconName: 'checkmark-circle-outline',
        iconColor: '#4A6741',
        targetRoute: '/(screens)/profile/referral',
      });
    }

    // Notification de palier (uniquement lorsque le parrain reçoit encore une récompense vers le plafond)
    if (canRewardReferrer) {
      const newTotalCompleted = completedCount + 1;
      if ([5, 10, config.maxRewardsPerReferrer].includes(newTotalCompleted)) {
        pendingNotifications.push({
          userId: referrerId,
          idempotencyKey: `referral_milestone_${newTotalCompleted}:${referrerId}`,
          titleMg: 'Dingana lehibe amin’ny fanasana !',
          titleFr: 'Objectif de parrainage atteint !',
          messageMg: `Arahabaina ! Nahatratra mpiara-dia ${newTotalCompleted} voamarina ianao. Misaotra anao manamafy ny Fihavanana !`,
          messageFr: `Félicitations ! Vous avez atteint le palier de ${newTotalCompleted} filleuls validés sur Kanto MG. Le lien du Fihavanana grandit grâce à vous !`,
          category: 'reward',
          badgeText: `Palier ${newTotalCompleted}`,
          badgeType: 'reward',
          iconName: 'trophy-outline',
          iconColor: '#D97706',
          targetRoute: '/(screens)/profile/referral',
        });
      }
    }

    pendingNotifications.push({
      userId: refereeId,
      idempotencyKey: `referral_completed_referee:${referral.id}`,
      titleMg: 'Parrainage voamarina tanteraka !',
      titleFr: 'Parrainage validé avec succès !',
      messageMg: `Voamarina tanteraka ny kaontinao nampiasa fanasana. Tohizo ny fitetezana ny ohabolana, angano ary lalao ao amin'ny Kanto MG !`,
      messageFr: `Votre compte parrainé est désormais définitivement actif et validé. Explorez dès maintenant tous les contes et proverbes !`,
      category: 'reward',
      badgeText: 'Voamarina',
      badgeType: 'new',
      iconName: 'ribbon-outline',
      iconColor: '#4A6741',
      targetRoute: '/(screens)/profile/referral',
    });

    return {
      completed: true,
      referrerXp: referrerXpAward,
      referrerCoins: referrerCoinsAward,
      refereeXp: finalRefereeXp,
      refereeCoins: finalRefereeCoins,
      refereeProgress,
      pendingNotifications,
      progressEvents,
    };
  }

  /**
   * Valide définitivement le parrainage et distribue les récompenses de façon atomique et idempotente.
   * Les notifications et événements leaderboard sont émis uniquement après commit.
   */
  async completeReferral(refereeId: string): Promise<{
    completed: boolean;
    referrerXp: number;
    referrerCoins: number;
    refereeXp: number;
    refereeCoins: number;
  }> {
    const coinsConfig = await this.getSafeCoinsConfig();
    const result = await this.prisma.$transaction(async (tx) => {
      return this.executeCompleteReferral(refereeId, tx, undefined, coinsConfig);
    });

    await this.dispatchPostCommitSideEffects(
      result.progressEvents,
      result.pendingNotifications,
    );

    return {
      completed: result.completed,
      referrerXp: result.referrerXp,
      referrerCoins: result.referrerCoins,
      refereeXp: result.refereeXp,
      refereeCoins: result.refereeCoins,
    };
  }

  // ─── Administration & Modération ──────────────────────────────────────────

  /**
   * Diagnostic des notifications et événements de parrainage pour l'administration.
   */
  async getAdminReferralNotifications(limit = 50) {
    const safeLimit = Math.min(100, Math.max(1, limit));
    const [total, notifications] = await Promise.all([
      this.prisma.notification.count({
        where: { targetRoute: { contains: 'referral' } },
      }),
      this.prisma.notification.findMany({
        where: { targetRoute: { contains: 'referral' } },
        orderBy: { createdAt: 'desc' },
        take: safeLimit,
        include: {
          user: {
            select: { id: true, name: true, email: true, username: true },
          },
        },
      }),
    ]);

    return {
      total,
      limit: safeLimit,
      items: notifications.map((n) => ({
        id: n.id,
        userId: n.userId,
        recipientName: n.user?.name || n.user?.username || 'Membre Kanto',
        recipientEmail: n.user?.email || null,
        titleFr: n.titleFr,
        titleMg: n.titleMg,
        messageFr: n.messageFr,
        badgeText: n.badgeText,
        badgeType: n.badgeType,
        targetRoute: n.targetRoute,
        isRead: n.isRead,
        createdAt: n.createdAt,
      })),
    };
  }

  /**
   * Tableau de bord global du parrainage pour l'administration.
   */
  async getAdminOverview() {
    const config = await this.getOrCreateConfig();

    const [
      totalCodes,
      totalReferrals,
      pendingCount,
      completedCount,
      rejectedCount,
      sumStats,
      referralNotificationsCount,
      totalClicksAggregate,
    ] = await Promise.all([
      this.prisma.referralCode.count(),
      this.prisma.referral.count(),
      this.prisma.referral.count({ where: { status: ReferralStatus.PENDING } }),
      this.prisma.referral.count({
        where: { status: ReferralStatus.COMPLETED },
      }),
      this.prisma.referral.count({
        where: { status: ReferralStatus.REJECTED },
      }),
      this.prisma.referral.aggregate({
        where: { status: ReferralStatus.COMPLETED },
        _sum: {
          referrerXpAwarded: true,
          referrerCoinsAwarded: true,
          refereeXpAwarded: true,
          refereeCoinsAwarded: true,
        },
      }),
      this.prisma.notification.count({
        where: { targetRoute: { contains: 'referral' } },
      }),
      this.prisma.referralCode.aggregate({
        _sum: { clicksCount: true },
      }),
    ]);

    const totalClicks = totalClicksAggregate._sum.clicksCount || 0;
    const conversionRate =
      totalClicks > 0
        ? Number(((completedCount / totalClicks) * 100).toFixed(1))
        : 0;

    return {
      config,
      metrics: {
        totalCodes,
        totalClicks,
        totalReferrals,
        pendingCount,
        completedCount,
        rejectedCount,
        conversionRate,
        totalXpDistributed:
          (sumStats._sum.referrerXpAwarded || 0) +
          (sumStats._sum.refereeXpAwarded || 0),
        totalCoinsDistributed:
          (sumStats._sum.referrerCoinsAwarded || 0) +
          (sumStats._sum.refereeCoinsAwarded || 0),
        referralNotificationsCount,
      },
    };
  }

  /**
   * Liste paginée des parrainages pour l'administration.
   */
  async getAdminReferralsList(query: AdminReferralQueryDto) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 20)));
    const skip = (page - 1) * limit;

    const where: any = {};
    if (
      query.status &&
      Object.values(ReferralStatus).includes(query.status as any)
    ) {
      where.status = query.status as ReferralStatus;
    }

    if (query.search && query.search.trim()) {
      const q = query.search.trim();
      where.OR = [
        { code: { contains: q, mode: 'insensitive' } },
        { referrer: { name: { contains: q, mode: 'insensitive' } } },
        { referrer: { email: { contains: q, mode: 'insensitive' } } },
        { referee: { name: { contains: q, mode: 'insensitive' } } },
        { referee: { email: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const [total, items] = await Promise.all([
      this.prisma.referral.count({ where }),
      this.prisma.referral.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          referrer: {
            select: { id: true, name: true, email: true, username: true },
          },
          referee: {
            select: { id: true, name: true, email: true, username: true },
          },
        },
      }),
    ]);

    return {
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Met à jour la configuration du programme avec journalisation d'audit.
   */
  async updateAdminConfig(dto: UpdateReferralConfigDto, adminUserId: string) {
    const current = await this.getOrCreateConfig();

    const updated = await this.prisma.referralConfig.update({
      where: { id: 'default' },
      data: {
        isEnabled: dto.isEnabled ?? current.isEnabled,
        referrerXp: dto.referrerXp ?? current.referrerXp,
        referrerCoins: dto.referrerCoins ?? current.referrerCoins,
        refereeXp: dto.refereeXp ?? current.refereeXp,
        refereeCoins: dto.refereeCoins ?? current.refereeCoins,
        maxRewardsPerReferrer:
          dto.maxRewardsPerReferrer ?? current.maxRewardsPerReferrer,
        requireFirstActivity:
          dto.requireFirstActivity ?? current.requireFirstActivity,
        welcomeMessageMg: dto.welcomeMessageMg ?? current.welcomeMessageMg,
        welcomeMessageFr: dto.welcomeMessageFr ?? current.welcomeMessageFr,
      },
    });

    // Journalisation d'audit
    try {
      await this.prisma.adminAuditLog.create({
        data: {
          userId: adminUserId,
          action: 'SETTINGS_UPDATED',
          targetType: 'SYSTEM',
          targetId: 'referral_config',
          targetLabel: 'Configuration du Programme de Parrainage',
          reason:
            'Mise à jour des paramètres du parrainage par un administrateur',
          details: JSON.parse(
            JSON.stringify({
              previous: current,
              updated: dto,
            }),
          ),
        },
      });
    } catch (auditErr) {
      this.logger.warn(`Erreur log audit parrainage : ${auditErr}`);
    }

    return updated;
  }
}
