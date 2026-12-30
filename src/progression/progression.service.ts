import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { isPrismaUniqueError } from '../common/utils/prisma-error.util.js';
import { RedisService } from '../redis/redis.service.js';
import {
  REALTIME_CHANNELS,
  LeaderboardRealtimePayload,
} from '../realtime/realtime.constants.js';
import { SyncProgressionDto } from './dto/sync-progression.dto.js';
import { ReplaceProgressionDto } from './dto/replace-progression.dto.js';
import {
  ClaimReadingXpDto,
  CompleteTimelineStageDto,
} from './dto/verified-progress.dto.js';
import { BadgesService } from '../badges/badges.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { NotificationCatalogService } from '../notifications/notification-catalog.service.js';
import { PlayerChallengeService } from '../games/player-challenge/player-challenge.service.js';
import {
  getLocalDateKey,
  normalizeTimezone,
  startOfUtcDay,
  toUtcDateKey,
} from '../common/utils/date.util.js';
import {
  CoinsEconomyConfig,
  DEFAULT_COINS_ECONOMY_CONFIG,
  MAX_ADMIN_XP_DELTA,
  MAX_DAILY_READING_XP,
  MAX_READING_ITEM_XP,
  MAX_STAGE_GAME_XP,
  MAX_TIMELINE_COMPLETIONS_PER_HOUR,
  MAX_VIRGIN_GAME_UNLOCK_INDEX,
  MAX_VIRGIN_REPLACE_XP,
  REDIS_COINS_CONFIG_KEY,
  STREAK_MILESTONE_DAYS,
  STREAK_XP_BONUS,
  calculateLevelFromXp,
  calculateLevelTransitionCoins,
  calculateLevelUpCoins as calcLevelUpCoins,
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
    @Optional()
    private readonly playerChallengeService?: PlayerChallengeService,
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
        if (isPrismaUniqueError(err)) {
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
    const todayKey = toUtcDateKey(today);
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
          if (!isPrismaUniqueError(err)) throw err;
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
        (this.isSameDay(lastLogin, today) ||
          lastLogin.getTime() > today.getTime())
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
   * Synchronise les niveaux/étoiles de jeux de manière bornée et sécurisée.
   * La soumission directe de transactions XP arbitraires par le client est bloquée (KANTO-SEC-001) :
   * les gains d'XP proviennent exclusivement des endpoints de jeu et de lecture vérifiés par le serveur.
   */
  async syncProgression(userId: string, dto: SyncProgressionDto) {
    if (dto.xpTransactions && dto.xpTransactions.length > 0) {
      throw new BadRequestException(
        'La soumission directe de transactions XP est désactivée. Utilisez les endpoints de jeu et de lecture validés par le serveur.',
      );
    }

    const result = await this.prisma.$transaction(async (tx) => {
      let progress = await tx.userProgress.findUnique({ where: { userId } });
      if (!progress) {
        progress = await tx.userProgress.create({
          data: {
            userId,
            totalXp: 0,
            level: 0,
            coins: 0,
            streakDays: 0,
          },
        });
      }

      if (dto.games && dto.games.length > 0) {
        for (const game of dto.games.slice(0, 30)) {
          const cleanGameType = String(game.gameType || '')
            .trim()
            .slice(0, 60);
          if (!cleanGameType) continue;

          const existingGame = await tx.gameProgression.findUnique({
            where: { userId_gameType: { userId, gameType: cleanGameType } },
          });
          const existingUnlocked = existingGame?.unlockedLevelIndex ?? 0;
          const requestedUnlocked = Math.min(
            MAX_VIRGIN_GAME_UNLOCK_INDEX,
            Math.max(0, Math.floor(Number(game.unlockedLevelIndex) || 0)),
          );
          const safeUnlocked = Math.max(existingUnlocked, requestedUnlocked);
          const existingStars = this.sanitizeLevelStars(
            existingGame?.levelStars as Record<string, unknown> | undefined,
          );
          const incomingStars = this.sanitizeLevelStars(game.levelStars);
          const mergedStars: Record<string, number | string[]> = {
            ...existingStars,
          };
          for (const [k, v] of Object.entries(incomingStars)) {
            const prev = mergedStars[k];
            if (typeof v === 'number' && typeof prev === 'number') {
              mergedStars[k] = Math.max(prev, v);
            } else if (Array.isArray(v) && Array.isArray(prev)) {
              mergedStars[k] = Array.from(new Set([...prev, ...v])).slice(
                0,
                50,
              );
            } else {
              mergedStars[k] = v;
            }
          }

          await tx.gameProgression.upsert({
            where: { userId_gameType: { userId, gameType: cleanGameType } },
            update: {
              unlockedLevelIndex: { set: safeUnlocked },
              levelStars: mergedStars,
            },
            create: {
              userId,
              gameType: cleanGameType,
              unlockedLevelIndex: safeUnlocked,
              levelStars: incomingStars,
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
      };
    });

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
   * Attribue des points d'XP de manière atomique et idempotente (si `deduplicate: true`),
   * recalcule le niveau et octroie les Vola selon la configuration économique serveur.
   */
  async awardVerifiedXp(params: {
    userId: string;
    amount: number;
    source: string;
    description?: string;
    deduplicate?: boolean;
    leaderboardSource?: string;
  }): Promise<{
    awarded: boolean;
    xpAwarded: number;
    totalXp: number;
    level: number;
    coins: number;
    streakDays: number;
  }> {
    const rawAmount = Number(params.amount);
    const safeAmount = Number.isFinite(rawAmount)
      ? Math.max(0, Math.ceil(rawAmount))
      : 0;
    const cleanSource = String(params.source || 'verified_action')
      .trim()
      .slice(0, 160);

    if (safeAmount === 0) {
      const p = await this.prisma.userProgress.findUnique({
        where: { userId: params.userId },
      });
      return {
        awarded: false,
        xpAwarded: 0,
        totalXp: p ? Number(p.totalXp) : 0,
        level: p ? p.level : 0,
        coins: p ? p.coins : 0,
        streakDays: p ? p.streakDays : 0,
      };
    }

    const coinsConfig = await this.getCoinsEconomyConfig();

    const updated = await this.prisma.$transaction(async (tx) => {
      if (params.deduplicate) {
        const existingTx = await tx.xpTransaction.findFirst({
          where: { userId: params.userId, source: cleanSource },
          select: { id: true },
        });
        if (existingTx) {
          const current = await tx.userProgress.findUnique({
            where: { userId: params.userId },
          });
          return {
            alreadyAwarded: true as const,
            progress: current,
            previousLevel: current?.level ?? 0,
            additionalCoins: 0,
          };
        }
      }

      let progress = await tx.userProgress.findUnique({
        where: { userId: params.userId },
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
            userId: params.userId,
            totalXp: safeAmount,
            level: initialLevel,
            coins: additionalCoins,
            streakDays: 0,
          },
        });
      } else {
        previousLevel = typeof progress.level === 'number' ? progress.level : 0;
        const incremented = await tx.userProgress.update({
          where: { userId: params.userId },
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
            where: { userId: params.userId },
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
          userId: params.userId,
          amount: safeAmount,
          source: cleanSource,
          description:
            params.description?.slice(0, 300) ||
            `Gain de ${safeAmount} XP via ${cleanSource}`,
        },
      });

      return {
        alreadyAwarded: false as const,
        progress,
        previousLevel,
        additionalCoins,
      };
    });

    if (updated.alreadyAwarded || !updated.progress) {
      return {
        awarded: false,
        xpAwarded: 0,
        totalXp: updated.progress ? Number(updated.progress.totalXp) : 0,
        level: updated.progress ? updated.progress.level : 0,
        coins: updated.progress ? updated.progress.coins : 0,
        streakDays: updated.progress ? updated.progress.streakDays : 0,
      };
    }

    await this.publishLeaderboardUpdate(
      params.userId,
      Number(updated.progress.totalXp),
      updated.progress.level,
      safeAmount,
      updated.progress.streakDays,
      params.leaderboardSource || cleanSource,
    );

    if (
      updated.progress.level > updated.previousLevel &&
      updated.progress.level >= 1
    ) {
      void this.sendLevelUpNotification(
        params.userId,
        updated.progress.level,
        updated.additionalCoins,
      );
    }

    return {
      awarded: true,
      xpAwarded: safeAmount,
      totalXp: Number(updated.progress.totalXp),
      level: updated.progress.level,
      coins: updated.progress.coins,
      streakDays: updated.progress.streakDays,
    };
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
    const res = await this.awardVerifiedXp({
      userId,
      amount,
      source,
      description,
      deduplicate: false,
    });
    return {
      totalXp: res.totalXp,
      level: res.level,
      streakDays: res.streakDays,
    };
  }

  /**
   * Attribue des micro-récompenses de lecture ou de palier de découverte (cappé et dédupliqué),
   * tout en validant côté serveur les défis de lecture associés.
   */
  async claimReadingXp(userId: string, dto: ClaimReadingXpDto) {
    const cleanItemId = dto.itemId?.trim();
    const milestone = dto.milestone;

    if (!cleanItemId && milestone === undefined) {
      throw new BadRequestException(
        'itemId ou milestone requis pour réclamer les XP de lecture.',
      );
    }

    if (
      milestone !== undefined &&
      (milestone < 10 || milestone > 1000 || milestone % 10 !== 0)
    ) {
      throw new BadRequestException(
        'Le palier de lecture doit être un multiple valide de 10.',
      );
    }

    let source: string;
    let requestedXp: number;
    let description: string;

    if (cleanItemId) {
      const elapsed = Math.floor(Number(dto.activeSeconds) || 0);
      if (elapsed < 15) {
        throw new BadRequestException(
          'Durée de lecture minimale (15s) non atteinte.',
        );
      }
      requestedXp = Math.min(
        MAX_READING_ITEM_XP,
        Math.max(1, Math.floor(elapsed / 60) || 1),
      );
      source = `reading_time:${cleanItemId}`;
      description = `Lecture culturelle (${dto.itemType || 'item'})`;
    } else {
      requestedXp = 1;
      source = `reading_milestone:${milestone}`;
      description = `Palier de découverte culturelle (${milestone} contenus)`;
    }

    // Plafond journalier strict sur les gains de lecture (anti-farming)
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentAggregate = await this.prisma.xpTransaction.aggregate({
      where: {
        userId,
        source: { startsWith: 'reading_' },
        createdAt: { gte: since24h },
      },
      _sum: { amount: true },
    });
    const earnedToday = Number(recentAggregate?._sum?.amount || 0);
    const remainingDailyQuota = Math.max(0, MAX_DAILY_READING_XP - earnedToday);

    let awardRes = {
      awarded: false,
      xpAwarded: 0,
      totalXp: 0,
      level: 0,
      coins: 0,
      streakDays: 0,
    };

    if (remainingDailyQuota > 0) {
      const boundedAmount = Math.min(requestedXp, remainingDailyQuota);
      awardRes = await this.awardVerifiedXp({
        userId,
        amount: boundedAmount,
        source,
        description,
        deduplicate: true,
        leaderboardSource: 'reading_claim',
      });
    } else {
      const p = await this.prisma.userProgress.findUnique({
        where: { userId },
      });
      awardRes = {
        awarded: false,
        xpAwarded: 0,
        totalXp: p ? Number(p.totalXp) : 0,
        level: p ? p.level : 0,
        coins: p ? p.coins : 0,
        streakDays: p ? p.streakDays : 0,
      };
    }

    if (cleanItemId && this.playerChallengeService) {
      await this.playerChallengeService.recordVerifiedProgress(userId, {
        actionType: 'proverb_read',
        eventId: `reading:${cleanItemId}`,
        timezone: dto.timezone,
      });
    }

    return {
      success: true,
      xpAwarded: awardRes.xpAwarded,
      alreadyAwarded: !awardRes.awarded && remainingDailyQuota > 0,
      dailyCapReached: remainingDailyQuota === 0,
      progress: {
        totalXp: awardRes.totalXp,
        level: awardRes.level,
        coins: awardRes.coins,
        streakDays: awardRes.streakDays,
      },
    };
  }

  /**
   * Valide et crédite la fin d'un niveau de Timeline (Fil du Temps) côté serveur.
   */
  async completeTimelineStage(userId: string, dto: CompleteTimelineStageDto) {
    if (dto.perfectRounds > dto.totalRounds) {
      throw new BadRequestException(
        'Le nombre de manches parfaites ne peut pas dépasser le total des manches.',
      );
    }

    const accuracy =
      dto.totalRounds > 0 ? dto.perfectRounds / dto.totalRounds : 0;
    const isActuallyPassed = dto.passed && accuracy >= 0.5;
    const source = `GAME_TIMELINE:${dto.themeId}:${dto.levelNumber}`;

    // Limite horaire anti-abus
    const since1h = new Date(Date.now() - 60 * 60 * 1000);
    const recentCompletions = await this.prisma.xpTransaction.count({
      where: {
        userId,
        source: { startsWith: 'GAME_TIMELINE:' },
        createdAt: { gte: since1h },
      },
    });

    const computedXp = isActuallyPassed
      ? Math.min(MAX_STAGE_GAME_XP, Math.max(10, dto.perfectRounds * 15))
      : Math.min(20, dto.perfectRounds * 3);

    const awardRes =
      recentCompletions < MAX_TIMELINE_COMPLETIONS_PER_HOUR && computedXp > 0
        ? await this.awardVerifiedXp({
            userId,
            amount: computedXp,
            source,
            description: `Fil du Temps (${dto.themeId} - Nv ${dto.levelNumber})`,
            deduplicate: true,
            leaderboardSource: 'GAME_TIMELINE',
          })
        : {
            awarded: false,
            xpAwarded: 0,
            totalXp: 0,
            level: 0,
            coins: 0,
            streakDays: 0,
          };

    // Mise à jour GameProgression pour `timeline`
    const existingGame = await this.prisma.gameProgression.findUnique({
      where: { userId_gameType: { userId, gameType: 'timeline' } },
    });
    const nextUnlocked = Math.min(
      MAX_VIRGIN_GAME_UNLOCK_INDEX,
      Math.max(
        existingGame?.unlockedLevelIndex ?? 0,
        isActuallyPassed ? dto.levelNumber : 0,
        dto.unlockedLevelIndex ?? 0,
      ),
    );
    const sanitizedStars = this.sanitizeLevelStars(dto.levelStars);
    await this.prisma.gameProgression.upsert({
      where: { userId_gameType: { userId, gameType: 'timeline' } },
      update: {
        unlockedLevelIndex: { set: nextUnlocked },
        levelStars: sanitizedStars,
      },
      create: {
        userId,
        gameType: 'timeline',
        unlockedLevelIndex: nextUnlocked,
        levelStars: sanitizedStars,
      },
    });

    if (this.playerChallengeService) {
      await this.playerChallengeService.recordVerifiedProgress(userId, {
        actionType: 'any_game_played',
        eventId: `timeline:${dto.themeId}:${dto.levelNumber}`,
        timezone: dto.timezone,
        metadata: { accuracy },
      });
    }

    return {
      success: true,
      xpAwarded: awardRes.xpAwarded,
      totalXp: awardRes.totalXp,
      level: awardRes.level,
      coins: awardRes.coins,
    };
  }

  /**
   * Fusionne uniquement la progression initiale d'un compte vierge lors du premier
   * rattachement invité -> compte, sous plafond strict.
   * Interdit tout écrasement sur un compte existant et ignore `coins`/`streakDays` clients.
   */
  async replaceProgression(userId: string, dto: ReplaceProgressionDto) {
    this.logger.log(
      `Demande de fusion initiale de progression pour l'utilisateur ${userId}`,
    );

    const rawTotalXp = Number(dto.totalXp) || 0;
    if (rawTotalXp > MAX_VIRGIN_REPLACE_XP) {
      throw new BadRequestException(
        `La progression initiale importée ne peut pas dépasser ${MAX_VIRGIN_REPLACE_XP} XP.`,
      );
    }

    const safeTotalXp = Math.min(
      MAX_VIRGIN_REPLACE_XP,
      Math.ceil(Math.max(0, rawTotalXp)),
    );
    const safeLevel = Math.max(0, this.calculateLevel(safeTotalXp));
    const coinsConfig = await this.getCoinsEconomyConfig();
    const safeCoins = calculateLevelTransitionCoins(0, safeLevel, coinsConfig);

    const result = await this.prisma.$transaction(async (tx) => {
      const existingProgress = await tx.userProgress.findUnique({
        where: { userId },
        select: { totalXp: true, coins: true, streakDays: true },
      });
      const existingGamesCount = await tx.gameProgression.count({
        where: { userId },
      });

      if (
        (existingProgress &&
          (Number(existingProgress.totalXp) > 0 ||
            existingProgress.coins > 0 ||
            existingProgress.streakDays > 0)) ||
        existingGamesCount > 0
      ) {
        throw new ForbiddenException(
          'La réécriture complète de la progression serveur est interdite pour un compte existant.',
        );
      }

      // 1. Upsert UserProgress vierge : `coins` et `streakDays` clients systématiquement ignorés
      const progress = await tx.userProgress.upsert({
        where: { userId },
        update: {
          totalXp: safeTotalXp,
          level: safeLevel,
          coins: safeCoins,
          streakDays: 0,
        },
        create: {
          userId,
          totalXp: safeTotalXp,
          level: safeLevel,
          coins: safeCoins,
          streakDays: 0,
        },
      });

      // 2. Enregistrer les GameProgressions initiales bornées
      if (dto.games && dto.games.length > 0) {
        await tx.gameProgression.deleteMany({ where: { userId } });

        for (const game of dto.games.slice(0, 30)) {
          const cleanGameType = String(game.gameType || '')
            .trim()
            .slice(0, 60);
          if (!cleanGameType) continue;

          await tx.gameProgression.create({
            data: {
              userId,
              gameType: cleanGameType,
              unlockedLevelIndex: Math.min(
                MAX_VIRGIN_GAME_UNLOCK_INDEX,
                Math.max(0, Math.floor(Number(game.unlockedLevelIndex) || 0)),
              ),
              levelStars: this.sanitizeLevelStars(game.levelStars),
            },
          });
        }
      }

      // 3. Tracer une transaction d'amorçage unique si XP > 0 (ignorer dto.xpTransactions brutes)
      if (safeTotalXp > 0) {
        await tx.xpTransaction.create({
          data: {
            userId,
            amount: safeTotalXp,
            source: 'guest_onboarding_merge',
            description: 'Importation initiale de progression invité vérifiée',
          },
        });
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
      safeTotalXp,
      result.progress.streakDays,
      'progression_replace',
    );

    return { progress: result.progress, games: result.games };
  }

  private sanitizeLevelStars(
    rawStars: Record<string, unknown> | undefined | null,
  ): Record<string, number | string[]> {
    if (!rawStars || typeof rawStars !== 'object' || Array.isArray(rawStars)) {
      return {};
    }
    const clean: Record<string, number | string[]> = {};
    for (const [key, val] of Object.entries(rawStars).slice(0, 100)) {
      const cleanKey = String(key).trim().slice(0, 64);
      if (!cleanKey) continue;

      if (typeof val === 'number' && Number.isFinite(val)) {
        clean[cleanKey] = Math.min(3, Math.max(0, Math.floor(val)));
      } else if (Array.isArray(val)) {
        clean[cleanKey] = val
          .slice(0, 50)
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.slice(0, 64));
      }
    }
    return clean;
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
    return startOfUtcDay(date);
  }

  /** Retourne la date locale du fuseau horaire normalisée à minuit UTC */
  private getDateOnlyForTimezone(date: Date, timeZone: string): Date {
    const key = getLocalDateKey(date, normalizeTimezone(timeZone));
    const [y, m, d] = key.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d));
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
