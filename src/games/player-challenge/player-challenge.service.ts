import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  getLocalDateKey,
  normalizeTimezone,
} from '../challenges/challenge-time.util.js';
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
  private catalogSeeded = false;

  constructor(private readonly prisma: PrismaService) {}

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
          update: {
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
          },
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

  private isPrismaUniqueError(err: unknown): boolean {
    return (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code?: string }).code === 'P2002'
    );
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
      if (!this.isPrismaUniqueError(err)) {
        throw err;
      }
      // En cas de concurrence (P2002), la lecture finale ci-dessous retourne l'état cohérent
    }

    const [activeRows, totalAssignedCount, totalCatalogCount] = await Promise.all([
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
    await this.expireOutdatedAssignments(userId);

    const amount = Math.max(1, dto.amount ?? 1);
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
        if (assignment.processedEvents.includes(dto.eventId)) {
          continue;
        }

        const rule = (assignment.challenge.validationRule ||
          {}) as ChallengeCatalogSeedItem['validationRule'];
        if (
          typeof rule.minAccuracy === 'number' &&
          typeof dto.metadata?.accuracy === 'number' &&
          dto.metadata.accuracy < rule.minAccuracy
        ) {
          continue;
        }

        const nextProgress = Math.min(
          assignment.targetCount,
          assignment.currentProgress + amount,
        );
        const isNowCompleted = nextProgress >= assignment.targetCount;

        await tx.userPlayerChallenge.update({
          where: { id: assignment.id },
          data: {
            currentProgress: nextProgress,
            status: isNowCompleted ? 'COMPLETED' : 'IN_PROGRESS',
            completedAt: isNowCompleted ? now : null,
            processedEvents: {
              push: dto.eventId,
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

    return this.prisma.$transaction(async (tx) => {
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
          success: false,
          xpAwarded: 0,
          coinsAwarded: 0,
          challenge: this.mapAssignmentToDto(assignment),
        };
      }

      const updated = await tx.userPlayerChallenge.update({
        where: { id: assignment.id },
        data: { rewardClaimed: true },
        include: { challenge: true },
      });

      await tx.userProgress.upsert({
        where: { userId },
        update: {
          totalXp: { increment: assignment.xpReward },
          ...(assignment.coinsReward > 0
            ? { coins: { increment: assignment.coinsReward } }
            : {}),
        },
        create: {
          userId,
          totalXp: assignment.xpReward,
          coins: assignment.coinsReward,
        },
      });

      await tx.xpTransaction.create({
        data: {
          userId,
          amount: assignment.xpReward,
          source: `PLAYER_CHALLENGE_${assignment.challenge.code}`,
          description: `Défi « ${assignment.challenge.titleFr} » accompli (+${assignment.xpReward} XP)`,
        },
      });

      return {
        success: true,
        xpAwarded: assignment.xpReward,
        coinsAwarded: assignment.coinsReward,
        challenge: this.mapAssignmentToDto(updated),
      };
    });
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
