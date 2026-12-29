import {
  BadRequestException,
  Injectable,
  Logger,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import {
  REALTIME_CHANNELS,
  LeaderboardRealtimePayload,
} from '../realtime/realtime.constants.js';
import { SyncProgressionDto } from './dto/sync-progression.dto.js';
import { ReplaceProgressionDto } from './dto/replace-progression.dto.js';
import { BadgesService } from '../badges/badges.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { NotificationCatalogService } from '../notifications/notification-catalog.service.js';
import {
  getLocalDateKey,
  normalizeTimezone,
} from '../games/challenges/challenge-time.util.js';
import {
  CoinsEconomyConfig,
  DEFAULT_COINS_ECONOMY_CONFIG,
  MAX_ADMIN_XP_DELTA,
  MAX_REPLACE_COINS,
  MAX_REPLACE_STREAK,
  MAX_REPLACE_XP,
  MAX_SINGLE_SYNC_TX_XP,
  MAX_SYNC_BATCH_SIZE,
  REDIS_COINS_CONFIG_KEY,
  STREAK_MILESTONE_DAYS,
  STREAK_XP_BONUS,
  calculateLevelFromXp,
  calculateLevelTransitionCoins,
  calculateLevelUpCoins as calcLevelUpCoins,
  isDedupableXpSource,
} from './progression.constants.js';

@Injectable()
export class ProgressionService {
  private readonly logger = new Logger(ProgressionService.name);
  private readonly activeLevelUpNotifications = new Set<string>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly badgesService: BadgesService,
    @Optional() private readonly notificationsService?: NotificationsService,
    @Optional()
    private readonly notificationCatalogService?: NotificationCatalogService,
  ) {}

  /**
   * Récupère la progression globale et par jeu d'un utilisateur.
   */
  async getProgression(userId: string) {
    let progress = await this.prisma.userProgress.findUnique({
      where: { userId },
    });

    if (!progress) {
      try {
        progress = await this.prisma.userProgress.create({
          data: { userId, totalXp: 0, level: 0, coins: 0, streakDays: 0 },
        });
      } catch (err) {
        if (this.isPrismaUniqueError(err)) {
          progress = await this.prisma.userProgress.findUnique({
            where: { userId },
          });
        } else {
          throw err;
        }
      }
    }

    const gameProgressions = await this.prisma.gameProgression.findMany({
      where: { userId },
    });

    const today = this.getDateOnly(new Date());
    const yesterday = new Date(today);
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    const lastLogin = progress?.lastLoginDate
      ? this.getDateOnly(new Date(progress.lastLoginDate))
      : null;
    const isStreakActive = Boolean(
      progress &&
        progress.streakDays > 0 &&
        lastLogin &&
        lastLogin.getTime() >= yesterday.getTime(),
    );

    return {
      progress: progress
        ? {
            ...progress,
            effectiveStreakDays: isStreakActive ? progress.streakDays : 0,
            streakActive: isStreakActive,
          }
        : progress,
      games: gameProgressions,
    };
  }

  /**
   * Enregistre une connexion quotidienne et met à jour le streak de manière atomique.
   * - Connexion le lendemain → streak++
   * - Connexion le même jour → idempotent (déjà enregistré)
   * - Connexion après un gap → streak repart à 1
   * Bonus XP : 5 XP × min(streakDays, 7) — max 35 XP/jour
   */
  async recordDailyLogin(
    userId: string,
    timezone?: string,
  ): Promise<{
    progress: {
      streakDays: number;
      totalXp: number;
      level: number;
      coins: number;
    };
    xpBonus: number;
    streakStatus: 'continued' | 'started' | 'already_recorded';
  }> {
    const today = timezone
      ? this.getDateOnlyForTimezone(new Date(), timezone)
      : this.getDateOnly(new Date());
    const todayKey = today.toISOString().slice(0, 10);
    const coinsConfig = await this.getCoinsEconomyConfig();

    const result = await this.prisma.$transaction(async (tx) => {
      let progress = await tx.userProgress.findUnique({ where: { userId } });
      let previousLevel = progress?.level ?? 0;
      let additionalCoins = 0;

      // Premier enregistrement (protégé contre une création concurrente via P2002)
      if (!progress) {
        const xpBonus = STREAK_XP_BONUS[1];
        const newLevel = this.calculateLevel(xpBonus);
        previousLevel = 0;
        try {
          progress = await tx.userProgress.create({
            data: {
              userId,
              totalXp: xpBonus,
              level: newLevel,
              coins: 0,
              streakDays: 1,
              lastLoginDate: today,
            },
          });
        } catch (err) {
          if (!this.isPrismaUniqueError(err)) throw err;
          const concurrent = await tx.userProgress.findUnique({
            where: { userId },
          });
          return {
            progress: {
              streakDays: concurrent?.streakDays ?? 1,
              totalXp: Math.ceil(Number(concurrent?.totalXp ?? xpBonus)),
              level: concurrent?.level ?? newLevel,
              coins: concurrent?.coins ?? 0,
            },
            xpBonus: 0,
            previousLevel: concurrent?.level ?? newLevel,
            additionalCoins: 0,
            isInitialUserProgress: false,
            streakStatus: 'already_recorded' as const,
          };
        }

        if (xpBonus > 0) {
          await tx.xpTransaction.create({
            data: {
              userId,
              amount: xpBonus,
              source: `daily_login:${todayKey}`,
              description: 'Premier jour de connexion',
            },
          });
        }
        return {
          progress: {
            streakDays: 1,
            totalXp: xpBonus,
            level: newLevel,
            coins: 0,
          },
          xpBonus,
          previousLevel,
          additionalCoins: 0,
          isInitialUserProgress: true,
          streakStatus: 'started' as const,
        };
      }

      const lastLogin = progress.lastLoginDate
        ? this.getDateOnly(new Date(progress.lastLoginDate))
        : null;

      // Même jour (ou date future suite à un changement de fuseau) → idempotent
      if (
        lastLogin &&
        (this.isSameDay(lastLogin, today) || lastLogin.getTime() > today.getTime())
      ) {
        return {
          progress: {
            streakDays: progress.streakDays,
            totalXp: Math.ceil(Number(progress.totalXp)),
            level: progress.level,
            coins: progress.coins,
          },
          xpBonus: 0,
          previousLevel: progress.level,
          additionalCoins: 0,
          isInitialUserProgress: false,
          streakStatus: 'already_recorded' as const,
        };
      }

      // Vérifier si le streak se poursuit (connexion hier)
      const yesterday = new Date(today);
      yesterday.setUTCDate(yesterday.getUTCDate() - 1);
      const streakContinued = lastLogin
        ? this.isSameDay(lastLogin, yesterday)
        : false;
      const newStreakDays = streakContinued ? progress.streakDays + 1 : 1;
      const xpBonus = STREAK_XP_BONUS[Math.min(newStreakDays, 7)];

      // Calcul des nouveaux XP / niveau / pièces — Toujours arrondi supérieur sans virgule
      const currentXp = Number(progress.totalXp);
      const newTotalXp = Math.ceil(currentXp + xpBonus);
      previousLevel = typeof progress.level === 'number' ? progress.level : 0;
      const newLevel = this.calculateLevel(newTotalXp);
      additionalCoins = calculateLevelTransitionCoins(
        previousLevel,
        newLevel,
        coinsConfig,
      );
      if (coinsConfig.enabled) {
        // Paliers méritoires de fidélité pour les pièces (très rares)
        if (newStreakDays === 7) {
          additionalCoins += coinsConfig.streakBonus7;
        } else if (newStreakDays === 14) {
          additionalCoins += coinsConfig.streakBonus14;
        } else if (newStreakDays === 30) {
          additionalCoins += coinsConfig.streakBonus30;
        }
      }

      // Mise à jour atomique conditionnelle : empêche le double crédit lors de requêtes concurrentes
      const claimResult = await tx.userProgress.updateMany({
        where: {
          userId,
          OR: [{ lastLoginDate: null }, { lastLoginDate: { lt: today } }],
        },
        data: {
          streakDays: newStreakDays,
          lastLoginDate: today,
          totalXp: { increment: xpBonus },
          level: newLevel,
          ...(additionalCoins > 0
            ? { coins: { increment: additionalCoins } }
            : {}),
        },
      });

      if (claimResult.count === 0) {
        const latest = await tx.userProgress.findUnique({ where: { userId } });
        return {
          progress: {
            streakDays: latest?.streakDays ?? progress.streakDays,
            totalXp: Math.ceil(Number(latest?.totalXp ?? progress.totalXp)),
            level: latest?.level ?? progress.level,
            coins: latest?.coins ?? progress.coins,
          },
          xpBonus: 0,
          previousLevel: latest?.level ?? progress.level,
          additionalCoins: 0,
          isInitialUserProgress: false,
          streakStatus: 'already_recorded' as const,
        };
      }

      // Relecture de l'état atomique pour recalculer exactement le niveau en cas d'XP concurrent
      const updatedProgress = await tx.userProgress.findUnique({
        where: { userId },
      });
      const finalTotalXp = Math.ceil(
        Number(updatedProgress?.totalXp ?? newTotalXp),
      );
      const finalLevel = this.calculateLevel(finalTotalXp);
      const finalCoins =
        updatedProgress?.coins ?? (progress.coins || 0) + additionalCoins;

      if (updatedProgress && finalLevel !== updatedProgress.level) {
        await tx.userProgress.update({
          where: { userId },
          data: { level: finalLevel },
        });
      }

      // Enregistrement de la transaction XP bonus
      if (xpBonus > 0) {
        await tx.xpTransaction.create({
          data: {
            userId,
            amount: xpBonus,
            source: `daily_login:${todayKey}`,
            description: `Série de ${newStreakDays} jour${newStreakDays > 1 ? 's' : ''} consécutif${newStreakDays > 1 ? 's' : ''}`,
          },
        });
      }

      return {
        progress: {
          streakDays: newStreakDays,
          totalXp: finalTotalXp,
          level: finalLevel,
          coins: finalCoins,
        },
        xpBonus,
        previousLevel,
        additionalCoins,
        isInitialUserProgress: false,
        streakStatus: streakContinued
          ? ('continued' as const)
          : ('started' as const),
      };
    });

    if (result.xpBonus > 0) {
      await this.publishLeaderboardUpdate(
        userId,
        result.progress.totalXp,
        result.progress.level,
        result.xpBonus,
        result.progress.streakDays,
        'daily_login',
      );
    }

    // 1. Notification in-app de bienvenue lors de la première connexion
    if (result.isInitialUserProgress) {
      void this.sendWelcomeNotification(userId);
    }

    // 2. Notification de palier de série de connexion (3, 7, 14, 30, 60, 90, 180, 365 jours)
    if (
      result.streakStatus === 'continued' &&
      (STREAK_MILESTONE_DAYS as readonly number[]).includes(
        result.progress.streakDays,
      )
    ) {
      void this.sendStreakMilestoneNotification(
        userId,
        result.progress.streakDays,
        todayKey,
      );
    }

    // 3. Notification de montée de niveau — uniquement si du XP a réellement été octroyé dans cet appel
    if (
      result.xpBonus > 0 &&
      result.progress.level > result.previousLevel &&
      result.progress.level >= 1
    ) {
      void this.sendLevelUpNotification(
        userId,
        result.progress.level,
        result.additionalCoins,
      );
    }

    return result;
  }

  /**
   * Synchronise les points d'XP accumulés (hors ligne) et les progressions de jeu.
   * Applique des plafonds anti-triche, la déduplication stricte et la config économique des Vola.
   */
  async syncProgression(userId: string, dto: SyncProgressionDto) {
    this.logger.log(
      `Synchronisation de la progression pour l'utilisateur ${userId}`,
    );

    const coinsConfig = await this.getCoinsEconomyConfig();

    const result = await this.prisma.$transaction(async (tx) => {
      let totalXpToAdd = 0;
      const seenSourcesInBatch = new Set<string>();

      // 1. Traiter les transactions XP (bornées et dédupliquées)
      if (dto.xpTransactions && dto.xpTransactions.length > 0) {
        const batch = dto.xpTransactions.slice(0, MAX_SYNC_BATCH_SIZE);
        for (const xpTx of batch) {
          const rawAmount = Number(xpTx.amount);
          if (!Number.isFinite(rawAmount) || rawAmount <= 0) continue;

          const safeAmount = Math.min(
            MAX_SINGLE_SYNC_TX_XP,
            Math.ceil(rawAmount),
          );
          const cleanSource = String(xpTx.source || 'game_play')
            .trim()
            .slice(0, 160);

          // Déduplication des sources uniques : temps de lecture, quiz UGC, défis, badges, daily login
          if (isDedupableXpSource(cleanSource)) {
            if (seenSourcesInBatch.has(cleanSource)) continue;
            const existing = await tx.xpTransaction.findFirst({
              where: { userId, source: cleanSource },
              select: { id: true },
            });
            if (existing) continue;
            seenSourcesInBatch.add(cleanSource);
          }

          totalXpToAdd = Math.ceil(totalXpToAdd + safeAmount);
          await tx.xpTransaction.create({
            data: {
              userId,
              amount: safeAmount,
              source: cleanSource,
              description: xpTx.description?.slice(0, 300),
            },
          });
        }
      }

      // 2. Mettre à jour UserProgress atomiquement (respecte coinsConfig)
      let progress = await tx.userProgress.findUnique({ where: { userId } });
      let previousLevel = progress?.level ?? 0;
      let additionalCoins = 0;

      if (!progress) {
        const initialLevel = this.calculateLevel(totalXpToAdd);
        previousLevel = 0;
        additionalCoins = calculateLevelTransitionCoins(
          0,
          initialLevel,
          coinsConfig,
        );
        progress = await tx.userProgress.create({
          data: {
            userId,
            totalXp: totalXpToAdd,
            level: initialLevel,
            coins: additionalCoins,
          },
        });
      } else if (totalXpToAdd > 0) {
        const incremented = await tx.userProgress.update({
          where: { userId },
          data: {
            totalXp: { increment: totalXpToAdd },
          },
        });
        const actualNewTotal = Math.ceil(
          Number(incremented?.totalXp ?? Number(progress.totalXp) + totalXpToAdd),
        );
        const newLevel = this.calculateLevel(actualNewTotal);
        additionalCoins = calculateLevelTransitionCoins(
          previousLevel,
          newLevel,
          coinsConfig,
        );

        if (newLevel !== incremented.level || additionalCoins > 0) {
          progress = await tx.userProgress.update({
            where: { userId },
            data: {
              level: newLevel,
              ...(additionalCoins > 0
                ? { coins: { increment: additionalCoins } }
                : {}),
            },
          });
        } else {
          progress = incremented;
        }
      }

      // 3. Mettre à jour les GameProgressions (niveaux débloqués, étoiles)
      if (dto.games && dto.games.length > 0) {
        for (const game of dto.games.slice(0, 30)) {
          const safeUnlocked = Math.min(
            1000,
            Math.max(0, Math.floor(Number(game.unlockedLevelIndex) || 0)),
          );
          await tx.gameProgression.upsert({
            where: { userId_gameType: { userId, gameType: game.gameType } },
            update: {
              unlockedLevelIndex: { set: safeUnlocked },
              levelStars: game.levelStars,
            },
            create: {
              userId,
              gameType: game.gameType,
              unlockedLevelIndex: safeUnlocked,
              levelStars: game.levelStars,
            },
          });
        }
      }

      const updatedGames = await tx.gameProgression.findMany({
        where: { userId },
      });
      return {
        progress,
        games: updatedGames,
        totalXpAdded: totalXpToAdd,
        previousLevel,
        additionalCoins,
      };
    });

    if (result.totalXpAdded > 0 && result.progress) {
      await this.publishLeaderboardUpdate(
        userId,
        Number(result.progress.totalXp),
        result.progress.level,
        result.totalXpAdded,
        result.progress.streakDays,
        'sync',
      );
    }

    // Notification de montée de niveau — uniquement si une vraie progression a eu lieu dans cette sync
    if (
      result.progress &&
      result.totalXpAdded > 0 &&
      result.progress.level > result.previousLevel &&
      result.progress.level >= 1
    ) {
      void this.sendLevelUpNotification(
        userId,
        result.progress.level,
        result.additionalCoins,
      );
    }

    return { progress: result.progress, games: result.games };
  }

  /**
   * Statistiques globales de progression pour l'administration.
   * Agrégation SQL via groupBy (évite le chargement intégral de user_progress en mémoire).
   */
  async getAdminStats() {
    const today = this.getDateOnly(new Date());
    const yesterday = new Date(today);
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);

    const [totalPlayers, aggregate, activeStreaksCount, groupedLevels] =
      await Promise.all([
        this.prisma.userProgress.count(),
        this.prisma.userProgress.aggregate({
          _sum: { totalXp: true, coins: true },
          _max: { level: true, totalXp: true, streakDays: true },
          _avg: { level: true, totalXp: true },
        }),
        this.prisma.userProgress.count({
          where: {
            streakDays: { gt: 0 },
            lastLoginDate: { gte: yesterday },
          },
        }),
        this.prisma.userProgress.groupBy({
          by: ['level'],
          _count: { level: true },
        }),
      ]);

    const levelCounts: Record<number, number> = {};
    for (let i = 1; i <= 10; i++) levelCounts[i] = 0;
    for (const row of groupedLevels) {
      const lvl = Math.min(10, Math.max(1, row.level));
      levelCounts[lvl] = (levelCounts[lvl] || 0) + row._count.level;
    }

    return {
      totalPlayers,
      totalXpDistributed: Math.ceil(aggregate._sum.totalXp || 0),
      totalCoinsDistributed: aggregate._sum.coins || 0,
      maxLevel: aggregate._max.level || 1,
      highestXp: aggregate._max.totalXp || 0,
      maxStreakDays: aggregate._max.streakDays || 0,
      averageLevel: Math.round((aggregate._avg.level || 1) * 10) / 10,
      activeStreaksCount,
      levelDistribution: levelCounts,
    };
  }

  /**
   * Ajustement manuel de l'XP d'un joueur par un administrateur.
   */
  async adjustUserXp(targetUserId: string, xpDelta: number, reason?: string) {
    if (!Number.isFinite(xpDelta) || xpDelta === 0) {
      throw new BadRequestException(
        'Le delta XP doit être un nombre fini non nul.',
      );
    }
    const safeDelta = Math.max(
      -MAX_ADMIN_XP_DELTA,
      Math.min(MAX_ADMIN_XP_DELTA, Math.round(xpDelta)),
    );

    const updated = await this.prisma.$transaction(async (tx) => {
      let progress = await tx.userProgress.findUnique({
        where: { userId: targetUserId },
      });
      if (!progress) {
        progress = await tx.userProgress.create({
          data: {
            userId: targetUserId,
            totalXp: 0,
            level: 0,
            coins: 0,
            streakDays: 0,
          },
        });
      }

      const newTotalXp = Math.max(0, Math.ceil(progress.totalXp + safeDelta));
      const newLevel = this.calculateLevel(newTotalXp);

      const updatedProgress = await tx.userProgress.update({
        where: { userId: targetUserId },
        data: {
          totalXp: newTotalXp,
          level: newLevel,
        },
      });

      await tx.xpTransaction.create({
        data: {
          userId: targetUserId,
          amount: safeDelta,
          source: 'admin_adjustment',
          description: reason || 'Ajustement manuel par administrateur',
        },
      });

      return updatedProgress;
    });

    await this.publishLeaderboardUpdate(
      targetUserId,
      Number(updated.totalXp),
      updated.level,
      safeDelta,
      updated.streakDays,
      'admin_adjustment',
    );

    return updated;
  }

  /**
   * Attribue des points d'XP à un utilisateur (ex: encouragements, récompenses)
   * de manière atomique et en respectant la configuration économique des Vola.
   */
  async awardXp(
    userId: string,
    amount: number,
    source: string,
    description?: string,
  ): Promise<{ totalXp: number; level: number; streakDays: number }> {
    const rawAmount = Number(amount);
    const safeAmount = Number.isFinite(rawAmount)
      ? Math.max(0, Math.ceil(rawAmount))
      : 0;
    if (safeAmount === 0) {
      const p = await this.prisma.userProgress.findUnique({
        where: { userId },
      });
      return {
        totalXp: p ? Number(p.totalXp) : 0,
        level: p ? p.level : 0,
        streakDays: p ? p.streakDays : 0,
      };
    }

    const coinsConfig = await this.getCoinsEconomyConfig();

    const updated = await this.prisma.$transaction(async (tx) => {
      let progress = await tx.userProgress.findUnique({
        where: { userId },
      });
      let previousLevel = progress?.level ?? 0;
      let additionalCoins = 0;

      if (!progress) {
        const initialLevel = this.calculateLevel(safeAmount);
        previousLevel = 0;
        additionalCoins = calculateLevelTransitionCoins(
          0,
          initialLevel,
          coinsConfig,
        );
        progress = await tx.userProgress.create({
          data: {
            userId,
            totalXp: safeAmount,
            level: initialLevel,
            coins: additionalCoins,
            streakDays: 0,
          },
        });
      } else {
        previousLevel = typeof progress.level === 'number' ? progress.level : 0;
        const incremented = await tx.userProgress.update({
          where: { userId },
          data: {
            totalXp: { increment: safeAmount },
          },
        });
        const actualTotalXp = Math.ceil(
          Number(incremented?.totalXp ?? Number(progress.totalXp) + safeAmount),
        );
        const newLevel = this.calculateLevel(actualTotalXp);
        additionalCoins = calculateLevelTransitionCoins(
          previousLevel,
          newLevel,
          coinsConfig,
        );

        if (newLevel !== incremented.level || additionalCoins > 0) {
          progress = await tx.userProgress.update({
            where: { userId },
            data: {
              level: newLevel,
              ...(additionalCoins > 0
                ? { coins: { increment: additionalCoins } }
                : {}),
            },
          });
        } else {
          progress = incremented;
        }
      }

      await tx.xpTransaction.create({
        data: {
          userId,
          amount: safeAmount,
          source,
          description: description || `Gain de ${safeAmount} XP via ${source}`,
        },
      });

      return {
        progress,
        previousLevel,
        additionalCoins,
      };
    });

    await this.publishLeaderboardUpdate(
      userId,
      Number(updated.progress.totalXp),
      updated.progress.level,
      safeAmount,
      updated.progress.streakDays,
      source,
    );

    // Notification de montée de niveau
    if (
      updated.progress.level > updated.previousLevel &&
      updated.progress.level >= 1
    ) {
      void this.sendLevelUpNotification(
        userId,
        updated.progress.level,
        updated.additionalCoins,
      );
    }

    return {
      totalXp: Number(updated.progress.totalXp),
      level: updated.progress.level,
      streakDays: updated.progress.streakDays,
    };
  }

  /**
   * Remplace intégralement la progression d'un utilisateur.
   * Utilisé lorsque l'utilisateur choisit de garder sa progression locale
   * (écrasant la progression serveur existante).
   */
  async replaceProgression(userId: string, dto: ReplaceProgressionDto) {
    this.logger.log(
      `Remplacement complet de la progression pour l'utilisateur ${userId}`,
    );

    // Garde-fous d'intégrité : plafonnement des valeurs synchronisées et calcul serveur du niveau
    const safeTotalXp = Math.min(
      MAX_REPLACE_XP,
      Math.ceil(Math.max(0, Number(dto.totalXp) || 0)),
    );
    const safeLevel = Math.max(0, this.calculateLevel(safeTotalXp));
    const safeCoins = Math.min(
      MAX_REPLACE_COINS,
      Math.max(0, Math.floor(Number(dto.coins) || 0)),
    );
    const safeStreakDays = Math.min(
      MAX_REPLACE_STREAK,
      Math.max(0, Math.floor(Number(dto.streakDays) || 0)),
    );

    const result = await this.prisma.$transaction(async (tx) => {
      // 1. Upsert UserProgress avec les valeurs assainies et vérifiées
      const progress = await tx.userProgress.upsert({
        where: { userId },
        update: {
          totalXp: safeTotalXp,
          level: safeLevel,
          coins: safeCoins,
          streakDays: safeStreakDays,
        },
        create: {
          userId,
          totalXp: safeTotalXp,
          level: safeLevel,
          coins: safeCoins,
          streakDays: safeStreakDays,
        },
      });

      // 2. Remplacer les GameProgression si fournies
      if (dto.games && dto.games.length > 0) {
        await tx.gameProgression.deleteMany({ where: { userId } });

        for (const game of dto.games.slice(0, 30)) {
          await tx.gameProgression.create({
            data: {
              userId,
              gameType: game.gameType,
              unlockedLevelIndex: Math.min(
                1000,
                Math.max(0, Math.floor(Number(game.unlockedLevelIndex) || 0)),
              ),
              levelStars: game.levelStars,
            },
          });
        }
      }

      // 3. Enregistrer les transactions XP si fournies (historique borné & dédupliqué)
      if (dto.xpTransactions && dto.xpTransactions.length > 0) {
        const seenSources = new Set<string>();
        for (const xpTx of dto.xpTransactions.slice(0, MAX_SYNC_BATCH_SIZE)) {
          const rawAmount = Number(xpTx.amount);
          if (!Number.isFinite(rawAmount) || rawAmount <= 0) continue;
          const safeAmount = Math.min(
            MAX_SINGLE_SYNC_TX_XP,
            Math.ceil(rawAmount),
          );
          const cleanSource = String(xpTx.source || 'game_play')
            .trim()
            .slice(0, 160);
          if (isDedupableXpSource(cleanSource)) {
            if (seenSources.has(cleanSource)) continue;
            const existing = await tx.xpTransaction.findFirst({
              where: { userId, source: cleanSource },
              select: { id: true },
            });
            if (existing) continue;
            seenSources.add(cleanSource);
          }

          await tx.xpTransaction.create({
            data: {
              userId,
              amount: safeAmount,
              source: cleanSource,
              description: xpTx.description?.slice(0, 300),
            },
          });
        }
      }

      const updatedGames = await tx.gameProgression.findMany({
        where: { userId },
      });

      return { progress, games: updatedGames };
    });

    // Publier la mise à jour du leaderboard
    await this.publishLeaderboardUpdate(
      userId,
      Number(result.progress.totalXp),
      result.progress.level,
      0,
      result.progress.streakDays,
      'progression_replace',
    );

    return { progress: result.progress, games: result.games };
  }

  // ─────────────────────────────────────────────
  // Helpers privés
  // ─────────────────────────────────────────────

  /**
   * Publie les effets de bord post-commit (classement temps réel & notification de niveau)
   * lorsqu'un autre service (ex. parrainage) crédite XP/niveau/pièces dans sa propre transaction.
   */
  async notifyProgressionAwarded(params: {
    userId: string;
    totalXp: number;
    level: number;
    previousLevel: number;
    xpDelta: number;
    streakDays?: number;
    additionalCoins?: number;
    source: string;
  }): Promise<void> {
    if (params.xpDelta > 0) {
      await this.publishLeaderboardUpdate(
        params.userId,
        params.totalXp,
        params.level,
        params.xpDelta,
        params.streakDays,
        params.source,
      );
    }

    if (params.level > params.previousLevel && params.level >= 1) {
      void this.sendLevelUpNotification(
        params.userId,
        params.level,
        params.additionalCoins ?? 0,
      );
    }
  }

  /**
   * Publie un événement de mise à jour du classement sur Redis Pub/Sub.
   */
  private async publishLeaderboardUpdate(
    userId: string,
    totalXp: number,
    level: number,
    xpDelta: number,
    streakDays?: number,
    source?: string,
  ) {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, image: true },
      });

      const payload: LeaderboardRealtimePayload = {
        userId,
        totalXp,
        level,
        streakDays,
        name: user?.name || 'Utilisateur',
        image: user?.image || null,
        xpDelta,
        source,
        timestamp: Date.now(),
      };

      await this.redisService.publish(REALTIME_CHANNELS.LEADERBOARD, payload);
    } catch (err) {
      this.logger.warn(
        `⚠️ Impossible de publier la mise à jour leaderboard pour ${userId}: ${err}`,
      );
    }
  }

  /** Retourne une date normalisée (minuit UTC) */
  private getDateOnly(date: Date): Date {
    return new Date(
      Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
    );
  }

  /** Retourne la date locale du fuseau horaire normalisée à minuit UTC */
  private getDateOnlyForTimezone(date: Date, timeZone: string): Date {
    const key = getLocalDateKey(date, normalizeTimezone(timeZone));
    const [y, m, d] = key.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d));
  }

  private isPrismaUniqueError(err: unknown): boolean {
    return (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code?: string }).code === 'P2002'
    );
  }

  /** Vérifie si deux dates correspondent au même jour UTC */
  private isSameDay(a: Date, b: Date): boolean {
    return (
      a.getUTCFullYear() === b.getUTCFullYear() &&
      a.getUTCMonth() === b.getUTCMonth() &&
      a.getUTCDate() === b.getUTCDate()
    );
  }

  /** Récupère la configuration économique des pièces (depuis Redis ou valeurs par défaut) */
  async getCoinsEconomyConfig(): Promise<CoinsEconomyConfig> {
    try {
      const cached = await this.redisService.get<CoinsEconomyConfig>(
        REDIS_COINS_CONFIG_KEY,
      );
      if (cached && typeof cached === 'object') {
        return { ...DEFAULT_COINS_ECONOMY_CONFIG, ...cached };
      }
    } catch {
      // Ignorer silencieusement et utiliser le fallback
    }
    return DEFAULT_COINS_ECONOMY_CONFIG;
  }

  /**
   * Bonus de pièces lors d'une montée de niveau (délègue à la source unique de vérité).
   */
  private calculateLevelUpCoins(level: number, multiplier = 1): number {
    return calcLevelUpCoins(level, multiplier);
  }

  /** Calcule le niveau à partir de l'XP total (délègue à la source unique de vérité). */
  private calculateLevel(xp: number): number {
    return calculateLevelFromXp(xp);
  }

  /**
   * Envoie une notification in-app & push de bienvenue lors du premier accès.
   */
  private async sendWelcomeNotification(userId: string): Promise<void> {
    if (!this.notificationsService) return;
    try {
      const existing = await this.prisma.notification.findFirst({
        where: {
          userId,
          OR: [
            { titleFr: { contains: 'Bienvenue sur Kanto' } },
            { badgeText: 'Tongasoa' },
          ],
        },
      });
      if (existing) {
        return;
      }

      const tpl = this.notificationCatalogService
        ? await this.notificationCatalogService.resolveTemplate('WELCOME')
        : null;
      if (this.notificationCatalogService && !tpl) return;

      await this.notificationsService.createNotification({
        userId,
        isBroadcast: false,
        titleMg: tpl?.titleMg || 'Tongasoa eto amin’ny Kanto',
        titleFr: tpl?.titleFr || 'Bienvenue sur Kanto MG',
        messageMg:
          tpl?.messageMg ||
          'Faly mandray anao izahay. Diniho ny ohabolana, angano, kabary, lesona ary lalao mirakitra ny kolontsaina malagasy.',
        messageFr:
          tpl?.messageFr ||
          'Nous sommes ravis de vous accueillir. Explorez les proverbes, contes, cours de langue, histoire et jeux traditionnels malgaches.',
        category: tpl?.category || 'culture',
        badgeText: tpl?.badgeText || 'Tongasoa',
        badgeType: tpl?.badgeType || 'new',
        iconName: tpl?.iconName || 'compass-outline',
        iconColor: tpl?.iconColor || '#C0392B',
        targetRoute: tpl?.targetRoute || '/(tabs)/(home)',
        idempotencyKey: `welcome_${userId}`,
      });
    } catch (err) {
      this.logger.warn(
        `Échec envoi notification bienvenue pour ${userId}: ${err}`,
      );
    }
  }

  /**
   * Envoie une notification in-app & push lors d'une montée de niveau.
   */
  private async sendLevelUpNotification(
    userId: string,
    newLevel: number,
    coinsReward = 0,
  ): Promise<void> {
    if (!this.notificationsService || newLevel <= 0) return;

    const lockKey = `${userId}:${newLevel}`;
    if (this.activeLevelUpNotifications.has(lockKey)) {
      this.logger.log(
        `ℹ️ [LevelUp] Notification pour le niveau ${newLevel} déjà en cours de traitement pour ${userId}, émission ignorée.`,
      );
      return;
    }
    this.activeLevelUpNotifications.add(lockKey);
    // Libération de précaution du verrou mémoire après 30s
    setTimeout(() => {
      this.activeLevelUpNotifications.delete(lockKey);
    }, 30_000);

    try {
      // Déduplication stricte : correspondance exacte (évite le faux positif "1" dans "Niveau 10")
      const existing = await this.prisma.notification.findFirst({
        where: {
          userId,
          category: 'reward',
          OR: [
            { badgeText: 'Level Up' },
            { badgeText: 'Ambaratonga' },
            { badgeText: 'Niveau' },
          ],
          AND: [
            {
              OR: [
                { titleFr: `Niveau ${newLevel} atteint` },
                { titleMg: `Ambaratonga vaovao : faha-${newLevel}` },
              ],
            },
          ],
        },
      });

      if (existing) {
        this.logger.log(
          `ℹ️ [LevelUp] Notification pour le niveau ${newLevel} déjà transmise à l'utilisateur ${userId}, émission ignorée.`,
        );
        return;
      }

      const coinsSuffixMg =
        coinsReward > 0 ? ` sady nahazo +${coinsReward} Vola` : '';
      const coinsSuffixFr =
        coinsReward > 0 ? ` avec un bonus de +${coinsReward} Vola` : '';

      const tpl = this.notificationCatalogService
        ? await this.notificationCatalogService.resolveTemplate('LEVEL_UP', {
            newLevel,
            coinsReward,
            coinsSuffixMg,
            coinsSuffixFr,
          })
        : null;
      if (this.notificationCatalogService && !tpl) return;

      await this.notificationsService.createNotification({
        userId,
        isBroadcast: false,
        titleMg: tpl?.titleMg || `Ambaratonga vaovao : faha-${newLevel}`,
        titleFr: tpl?.titleFr || `Niveau ${newLevel} atteint`,
        messageMg:
          tpl?.messageMg ||
          `Taratry ny fikirizanao izany. Niakatra ho ambaratonga faha-${newLevel} ianao${coinsSuffixMg}.`,
        messageFr:
          tpl?.messageFr ||
          `Votre progression continue. Vous venez d’atteindre le niveau ${newLevel}${coinsSuffixFr}.`,
        category: tpl?.category || 'reward',
        badgeText: tpl?.badgeText || 'Ambaratonga',
        badgeType: tpl?.badgeType || 'reward',
        iconName: tpl?.iconName || 'trophy-outline',
        iconColor: tpl?.iconColor || '#C58B38',
        targetRoute: tpl?.targetRoute || '/(tabs)/profil',
        idempotencyKey: `level_up_${userId}_${newLevel}`,
      });
    } catch (err) {
      this.logger.warn(
        `Échec envoi notification level up pour ${userId}: ${err}`,
      );
    }
  }

  /**
   * Envoie une notification in-app & push pour célébrer un palier de série de connexions consécutives.
   */
  private async sendStreakMilestoneNotification(
    userId: string,
    streakDays: number,
    dateKey?: string,
  ): Promise<void> {
    if (!this.notificationsService) return;
    try {
      const tpl = this.notificationCatalogService
        ? await this.notificationCatalogService.resolveTemplate(
            'STREAK_MILESTONE',
            { streakDays },
          )
        : null;
      if (this.notificationCatalogService && !tpl) return;

      await this.notificationsService.createNotification({
        userId,
        isBroadcast: false,
        titleMg: tpl?.titleMg || `Fahavitrihana : ${streakDays} andro misesy`,
        titleFr:
          tpl?.titleFr || `Série active : ${streakDays} jours consécutifs`,
        messageMg:
          tpl?.messageMg ||
          `Ny fikirizana no fototry ny fahalalana. Efa ${streakDays} andro misesy ianao no nandalina ny kolontsaina malagasy.`,
        messageFr:
          tpl?.messageFr ||
          `Belle constance : vous explorez le patrimoine et la langue malgaches depuis ${streakDays} jours d’affilée.`,
        category: tpl?.category || 'culture',
        badgeText: tpl?.badgeText || 'Fahavitrihana',
        badgeType: tpl?.badgeType || 'streak',
        iconName: tpl?.iconName || 'flame-outline',
        iconColor: tpl?.iconColor || '#E05615',
        targetRoute: tpl?.targetRoute || '/(tabs)/profil',
        idempotencyKey: `streak_milestone_${userId}_${streakDays}_${dateKey || this.getDateOnly(new Date()).toISOString().slice(0, 10)}`,
      });
    } catch (err) {
      this.logger.warn(
        `Échec envoi notification streak milestone pour ${userId}: ${err}`,
      );
    }
  }
}
