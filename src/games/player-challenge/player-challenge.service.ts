import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RedisService } from '../../redis/redis.service.js';
import { REALTIME_CHANNELS } from '../../realtime/realtime.constants.js';
import {
  CoinsEconomyConfig,
  DEFAULT_COINS_ECONOMY_CONFIG,
  REDIS_COINS_CONFIG_KEY,
  calculateLevelFromXp,
  calculateLevelTransitionCoins,
} from '../../progression/progression.constants.js';
import {
  getLocalDateKey,
  normalizeTimezone,
} from '../challenges/challenge-time.util.js';
import { isPrismaUniqueError } from '../../common/utils/prisma-error.util.js';
import {
  PLAYER_CHALLENGE_CATALOG,
  type ChallengeCatalogSeedItem,
} from './player-challenge.catalog.js';
import type {
  ChallengeCategoryValue,
  ClaimPlayerChallengeResultDto,
  PlayerChallengeHistoryResponseDto,
  PlayerChallengeItemDto,
  PlayerChallengesOverviewDto,
  ReportPlayerChallengeProgressDto,
} from './dto/player-challenge.dto.js';
import type { ChallengeStatusValue } from '../daily-challenge/dto/daily-challenge.dto.js';

@Injectable()
export class PlayerChallengeService {
  private readonly logger = new Logger(PlayerChallengeService.name);
  private readonly MAX_ACTIVE_CHALLENGES = 3;
  private readonly MAX_PROCESSED_EVENTS = 200;
  private readonly MAX_EVENT_AMOUNT = 10;
  private catalogSeeded = false;

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly redisService?: RedisService,
  ) {}

  private async getCoinsEconomyConfig(): Promise<CoinsEconomyConfig> {
    if (!this.redisService) return DEFAULT_COINS_ECONOMY_CONFIG;
    try {
      const cached = await this.redisService.get<CoinsEconomyConfig>(
        REDIS_COINS_CONFIG_KEY,
      );
      if (cached && typeof cached === 'object') {
        return { ...DEFAULT_COINS_ECONOMY_CONFIG, ...cached };
      }
    } catch {
      // Fallback par défaut si Redis indisponible
    }
    return DEFAULT_COINS_ECONOMY_CONFIG;
  }

  private async publishLeaderboardUpdate(
    userId: string,
    totalXp: number,
    level: number,
    xpDelta: number,
    streakDays: number,
    source: string,
  ): Promise<void> {
    if (!this.redisService) return;
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { name: true, image: true },
      });
      await this.redisService.publish(REALTIME_CHANNELS.LEADERBOARD, {
        userId,
        totalXp,
        level,
        streakDays,
        name: user?.name || 'Utilisateur',
        image: user?.image || null,
        xpDelta,
        source,
        timestamp: Date.now(),
      });
    } catch (err) {
      this.logger.warn(
        `[PlayerChallenge] Impossible de publier la mise à jour leaderboard pour ${userId}: ${String(err)}`,
      );
    }
  }

  /**
   * Synchronise de manière strictement idempotente le catalogue des défis sans jamais
   * supprimer ou écraser les attributions existantes des joueurs.
   */
  async ensureCatalogSeeded(): Promise<void> {
    if (this.catalogSeeded) return;
    try {
      for (const item of PLAYER_CHALLENGE_CATALOG) {
        await this.prisma.challengeCatalog.upsert({
          where: { id: item.id },
          // Préserver les réglages/modifications administratives sur les défis existants
          update: {},
          create: {
            id: item.id,
            code: item.code,
            titleFr: item.titleFr,
            titleMg: item.titleMg,
            descriptionFr: item.descriptionFr,
            descriptionMg: item.descriptionMg,
            category: item.category,
            actionType: item.actionType,
            validationRule: item.validationRule,
            targetCount: item.targetCount,
            xpReward: item.xpReward,
            coinsReward: item.coinsReward,
            durationHours: item.durationHours,
            sortOrder: item.sortOrder,
            isActive: true,
          },
        });
      }
      this.catalogSeeded = true;
    } catch (err) {
      this.logger.warn(
        `[PlayerChallenge] Échec seed idempotent du catalogue : ${String(err)}`,
      );
    }
  }

  private mapAssignmentToDto(row: {
    id: string;
    challengeId: string;
    status: string;
    currentProgress: number;
    targetCount: number;
    xpReward: number;
    coinsReward: number;
    rewardClaimed: boolean;
    assignedDateKey: string;
    createdAt: Date;
    expiresAt: Date;
    completedAt: Date | null;
    challenge: {
      code: string;
      titleFr: string;
      titleMg: string;
      descriptionFr: string;
      descriptionMg: string;
      category: string;
      actionType: string;
      validationRule: unknown;
    };
  }): PlayerChallengeItemDto {
    const rule = (row.challenge.validationRule ||
      {}) as ChallengeCatalogSeedItem['validationRule'];

    return {
      id: row.id,
      challengeId: row.challengeId,
      code: row.challenge.code,
      titleFr: row.challenge.titleFr,
      titleMg: row.challenge.titleMg,
      descriptionFr: row.challenge.descriptionFr,
      descriptionMg: row.challenge.descriptionMg,
      category: row.challenge.category as ChallengeCategoryValue,
      actionType: row.challenge.actionType,
      validationConditionFr: rule?.labelFr || row.challenge.descriptionFr,
      validationConditionMg: rule?.labelMg || row.challenge.descriptionMg,
      currentProgress: row.currentProgress,
      targetCount: row.targetCount,
      xpReward: row.xpReward,
      coinsReward: row.coinsReward,
      rewardClaimed: row.rewardClaimed,
      status: row.status as ChallengeStatusValue,
      assignedDateKey: row.assignedDateKey,
      createdAt: row.createdAt.toISOString(),
      expiresAt: row.expiresAt.toISOString(),
      completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    };
  }

  private async expireOutdatedAssignments(userId: string): Promise<void> {
    const now = new Date();
    await this.prisma.userPlayerChallenge.updateMany({
      where: {
        userId,
        status: { in: ['AVAILABLE', 'IN_PROGRESS'] },
        expiresAt: { lt: now },
      },
      data: {
        status: 'EXPIRED',
      },
    });
  }

  /**
   * Récupère les défis actifs du joueur et en attribue de nouveaux (jamais attribués auparavant)
   * jusqu'à MAX_ACTIVE_CHALLENGES.
   */
  async getOverview(
    userId: string | undefined,
    timezone?: string,
  ): Promise<PlayerChallengesOverviewDto> {
    const safeTz = normalizeTimezone(timezone);
    const dateKey = getLocalDateKey(new Date(), safeTz);

    if (!userId) {
      return {
        dateKey,
        timezone: safeTz,
        activeChallenges: [],
        catalogExhausted: false,
        totalAssignedCount: 0,
        totalCatalogCount: PLAYER_CHALLENGE_CATALOG.length,
        requiresAuth: true,
      };
    }

    await this.ensureCatalogSeeded();
    await this.expireOutdatedAssignments(userId);

    const activeWhere = {
      userId,
      OR: [
        { status: { in: ['AVAILABLE' as const, 'IN_PROGRESS' as const] } },
        { status: 'COMPLETED' as const, rewardClaimed: false },
      ],
    };

    try {
      await this.prisma.$transaction(async (tx) => {
        const currentActive = await tx.userPlayerChallenge.findMany({
          where: activeWhere,
          select: { id: true, status: true },
        });

        const slotsNeeded = Math.max(
          0,
          this.MAX_ACTIVE_CHALLENGES - currentActive.length,
        );
        if (slotsNeeded === 0) return;

        // Exclure TOUS les défis déjà attribués à ce joueur dans toute son histoire
        const pastAssignments = await tx.userPlayerChallenge.findMany({
          where: { userId },
          select: { challengeId: true },
        });
        const assignedIds = pastAssignments.map((a) => a.challengeId);

        const candidates = await tx.challengeCatalog.findMany({
          where: {
            isActive: true,
            ...(assignedIds.length > 0 ? { id: { notIn: assignedIds } } : {}),
          },
          orderBy: { sortOrder: 'asc' },
          take: slotsNeeded,
        });

        const now = new Date();
        for (const cat of candidates) {
          const expiresAt = new Date(
            now.getTime() + cat.durationHours * 3600 * 1000,
          );
          await tx.userPlayerChallenge.create({
            data: {
              userId,
              challengeId: cat.id,
              status: 'AVAILABLE',
              currentProgress: 0,
              targetCount: cat.targetCount,
              xpReward: cat.xpReward,
              coinsReward: cat.coinsReward,
              rewardClaimed: false,
              assignedDateKey: dateKey,
              timezone: safeTz,
              expiresAt,
            },
          });
        }
      });
    } catch (err) {
      if (!isPrismaUniqueError(err)) {
        throw err;
      }
      // En cas de concurrence (P2002), la lecture finale ci-dessous retourne l'état cohérent
    }

    const [activeRows, totalAssignedCount, totalCatalogCount] =
      await Promise.all([
        this.prisma.userPlayerChallenge.findMany({
          where: activeWhere,
          include: { challenge: true },
          orderBy: [{ createdAt: 'desc' }],
        }),
        this.prisma.userPlayerChallenge.count({ where: { userId } }),
        this.prisma.challengeCatalog.count({ where: { isActive: true } }),
      ]);

    return {
      dateKey,
      timezone: safeTz,
      activeChallenges: activeRows.map((r) => this.mapAssignmentToDto(r)),
      catalogExhausted:
        totalCatalogCount > 0 && totalAssignedCount >= totalCatalogCount,
      totalAssignedCount,
      totalCatalogCount,
    };
  }

  /**
   * Wrapper interne non bloquant destiné aux services backend (jeux, apprentissage, lecture)
   * pour enregistrer une progression de défi réellement vérifiée côté serveur.
   */
  async recordVerifiedProgress(
    userId: string | undefined,
    dto: ReportPlayerChallengeProgressDto,
  ): Promise<PlayerChallengesOverviewDto | null> {
    if (!userId) return null;
    try {
      return await this.reportProgress(userId, dto);
    } catch (err) {
      this.logger.warn(
        `[PlayerChallenge] Échec recordVerifiedProgress pour ${userId} (${dto.actionType}): ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
      return null;
    }
  }

  /**
   * Met à jour la progression des défis du joueur de manière idempotente via eventId.
   */
  async reportProgress(
    userId: string | undefined,
    dto: ReportPlayerChallengeProgressDto,
  ): Promise<PlayerChallengesOverviewDto> {
    if (!userId) {
      throw new UnauthorizedException(
        'Authentification requise pour enregistrer la progression.',
      );
    }

    const safeTz = normalizeTimezone(dto.timezone);
    const cleanEventId = String(dto.eventId || '').trim();
    if (!cleanEventId) {
      throw new BadRequestException('eventId requis.');
    }
    await this.expireOutdatedAssignments(userId);

    const amount = Math.min(
      this.MAX_EVENT_AMOUNT,
      Math.max(1, Math.floor(Number(dto.amount ?? 1) || 1)),
    );
    const matchingActionTypes =
      dto.actionType === 'any_game_played'
        ? ['any_game_played']
        : [dto.actionType, 'any_game_played'];

    await this.prisma.$transaction(async (tx) => {
      const candidates = await tx.userPlayerChallenge.findMany({
        where: {
          userId,
          status: { in: ['AVAILABLE', 'IN_PROGRESS'] },
          expiresAt: { gte: new Date() },
          challenge: {
            actionType: { in: matchingActionTypes },
          },
        },
        include: { challenge: true },
      });

      const now = new Date();
      for (const assignment of candidates) {
        if (assignment.processedEvents.includes(cleanEventId)) {
          continue;
        }
        if (assignment.processedEvents.length >= this.MAX_PROCESSED_EVENTS) {
          continue;
        }

        const rule = (assignment.challenge.validationRule ||
          {}) as ChallengeCatalogSeedItem['validationRule'];
        if (typeof rule.minAccuracy === 'number') {
          const providedAccuracy = dto.metadata?.accuracy;
          if (
            typeof providedAccuracy !== 'number' ||
            !Number.isFinite(providedAccuracy) ||
            providedAccuracy < rule.minAccuracy
          ) {
            continue;
          }
        }

        const nextProgress = Math.min(
          assignment.targetCount,
          assignment.currentProgress + amount,
        );
        const isNowCompleted = nextProgress >= assignment.targetCount;

        // Mise à jour atomique conditionnelle : garantit l'idempotence en cas d'appels parallèles
        await tx.userPlayerChallenge.updateMany({
          where: {
            id: assignment.id,
            status: { in: ['AVAILABLE', 'IN_PROGRESS'] },
            NOT: {
              processedEvents: { has: cleanEventId },
            },
          },
          data: {
            currentProgress: nextProgress,
            status: isNowCompleted ? 'COMPLETED' : 'IN_PROGRESS',
            completedAt: isNowCompleted ? now : null,
            processedEvents: {
              push: cleanEventId,
            },
          },
        });
      }
    });

    return this.getOverview(userId, safeTz);
  }

  /**
   * Réclame la récompense d'un défi complété dans une transaction atomique.
   */
  async claimReward(
    userId: string | undefined,
    assignmentId: string,
  ): Promise<ClaimPlayerChallengeResultDto> {
    if (!userId) {
      throw new UnauthorizedException(
        'Authentification requise pour réclamer une récompense.',
      );
    }

    const coinsConfig = await this.getCoinsEconomyConfig();

    const txResult = await this.prisma.$transaction(async (tx) => {
      const assignment = await tx.userPlayerChallenge.findUnique({
        where: { id: assignmentId },
        include: { challenge: true },
      });

      if (!assignment || assignment.userId !== userId) {
        throw new NotFoundException('Défi introuvable.');
      }

      if (assignment.status !== 'COMPLETED') {
        throw new BadRequestException(
          'Ce défi doit être terminé avant de réclamer la récompense.',
        );
      }

      if (assignment.rewardClaimed) {
        return {
          result: {
            success: false,
            xpAwarded: 0,
            coinsAwarded: 0,
            challenge: this.mapAssignmentToDto(assignment),
          },
          leaderboardUpdate: null as null | {
            totalXp: number;
            level: number;
            streakDays: number;
            xpDelta: number;
            source: string;
          },
        };
      }

      // Verrouillage atomique anti double-réclamation en concurrence
      const claimGuard = await tx.userPlayerChallenge.updateMany({
        where: {
          id: assignment.id,
          userId,
          status: 'COMPLETED',
          rewardClaimed: false,
        },
        data: { rewardClaimed: true },
      });

      if (claimGuard.count === 0) {
        const refreshed = await tx.userPlayerChallenge.findUnique({
          where: { id: assignment.id },
          include: { challenge: true },
        });
        return {
          result: {
            success: false,
            xpAwarded: 0,
            coinsAwarded: 0,
            challenge: this.mapAssignmentToDto(refreshed ?? assignment),
          },
          leaderboardUpdate: null,
        };
      }

      const updated = { ...assignment, rewardClaimed: true };
      const rewardCoins = coinsConfig.enabled
        ? Math.max(0, assignment.coinsReward)
        : 0;
      const source = `PLAYER_CHALLENGE_${assignment.challenge.code}`;

      const currentProgress = await tx.userProgress.findUnique({
        where: { userId },
      });
      const previousLevel = currentProgress?.level ?? 0;

      const upserted = await tx.userProgress.upsert({
        where: { userId },
        update: {
          totalXp: { increment: assignment.xpReward },
          ...(rewardCoins > 0 ? { coins: { increment: rewardCoins } } : {}),
        },
        create: {
          userId,
          totalXp: assignment.xpReward,
          level: calculateLevelFromXp(assignment.xpReward),
          coins: rewardCoins,
        },
      });

      const newTotalXp = Math.ceil(
        Number(
          upserted?.totalXp ??
            (currentProgress?.totalXp ?? 0) + assignment.xpReward,
        ),
      );
      const newLevel = calculateLevelFromXp(newTotalXp);
      const levelUpCoins = calculateLevelTransitionCoins(
        previousLevel,
        newLevel,
        coinsConfig,
      );

      if (upserted && (newLevel !== upserted.level || levelUpCoins > 0)) {
        await tx.userProgress.update({
          where: { userId },
          data: {
            level: newLevel,
            ...(levelUpCoins > 0 ? { coins: { increment: levelUpCoins } } : {}),
          },
        });
      }

      await tx.xpTransaction.create({
        data: {
          userId,
          amount: assignment.xpReward,
          source,
          description: `Défi « ${assignment.challenge.titleFr} » accompli (+${assignment.xpReward} XP)`,
        },
      });

      return {
        result: {
          success: true,
          xpAwarded: assignment.xpReward,
          coinsAwarded: rewardCoins + levelUpCoins,
          challenge: this.mapAssignmentToDto(updated),
        },
        leaderboardUpdate: {
          totalXp: newTotalXp,
          level: newLevel,
          streakDays: upserted?.streakDays ?? currentProgress?.streakDays ?? 0,
          xpDelta: assignment.xpReward,
          source,
        },
      };
    });

    if (txResult.leaderboardUpdate) {
      await this.publishLeaderboardUpdate(
        userId,
        txResult.leaderboardUpdate.totalXp,
        txResult.leaderboardUpdate.level,
        txResult.leaderboardUpdate.xpDelta,
        txResult.leaderboardUpdate.streakDays,
        txResult.leaderboardUpdate.source,
      );
    }

    return txResult.result;
  }

  /**
   * Retourne l'historique paginé des défis du joueur.
   */
  async getHistory(
    userId: string | undefined,
    page = 1,
    limit = 20,
  ): Promise<PlayerChallengeHistoryResponseDto> {
    if (!userId) {
      return { items: [], total: 0, page, limit, hasMore: false };
    }

    await this.expireOutdatedAssignments(userId);
    const skip = (page - 1) * limit;

    const [rows, total] = await Promise.all([
      this.prisma.userPlayerChallenge.findMany({
        where: { userId },
        include: { challenge: true },
        orderBy: [{ createdAt: 'desc' }],
        skip,
        take: limit,
      }),
      this.prisma.userPlayerChallenge.count({ where: { userId } }),
    ]);

    return {
      items: rows.map((r) => this.mapAssignmentToDto(r)),
      total,
      page,
      limit,
      hasMore: skip + rows.length < total,
    };
  }
}
