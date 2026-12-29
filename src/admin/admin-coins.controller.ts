import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Logger,
  NotFoundException,
  Optional,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import { AuthGuard, Roles, Session, type UserSession } from '../auth/index.js';
import { AdminAuditService } from './admin-audit.service.js';
import {
  CoinsEconomyConfig,
  DEFAULT_COINS_ECONOMY_CONFIG,
  REDIS_COINS_CONFIG_KEY,
} from '../progression/progression.constants.js';

class UpdateCoinsConfigDto {
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(10)
  levelUpCoinsMultiplier?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(500)
  streakBonus7?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(500)
  streakBonus14?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000)
  streakBonus30?: number;

  @IsOptional()
  @IsInt()
  @Min(100)
  @Max(100000)
  xpPerCoinRatio?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  ugcDailyCoinsCap?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  ugcPlaysPerCoin?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(720)
  ugcCooldownHours?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10000)
  ugcMaxCoinsPerDeck?: number;
}

class AdjustUserCoinsDto {
  @IsString()
  @IsNotEmpty()
  userId!: string;

  @IsInt()
  @Min(-50000)
  @Max(50000)
  amount!: number;

  @IsString()
  @MinLength(3)
  @MaxLength(300)
  reason!: string;
}

@Controller('admin/coins')
@UseGuards(AuthGuard)
@Roles(['ADMIN', 'admin'])
export class AdminCoinsController {
  private readonly logger = new Logger(AdminCoinsController.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    @Optional() private readonly auditService?: AdminAuditService,
  ) {}

  /**
   * Vue d'ensemble économique des Vola (pièces de monnaie Kanto) pour l'administration.
   */
  @Get('economy')
  async getCoinsEconomyOverview() {
    let currentConfig: CoinsEconomyConfig = DEFAULT_COINS_ECONOMY_CONFIG;
    try {
      const cached = await this.redisService.get<CoinsEconomyConfig>(
        REDIS_COINS_CONFIG_KEY,
      );
      if (cached && typeof cached === 'object') {
        currentConfig = { ...DEFAULT_COINS_ECONOMY_CONFIG, ...cached };
      }
    } catch (err) {
      this.logger.warn(`Erreur lors de la lecture du cache Redis : ${err}`);
    }

    const [aggregate, usersCountWithCoins, topHolders] = await Promise.all([
      this.prisma.userProgress.aggregate({
        _sum: { coins: true },
        _avg: { coins: true },
        _max: { coins: true },
      }),
      this.prisma.userProgress.count({
        where: { coins: { gt: 0 } },
      }),
      this.prisma.userProgress.findMany({
        where: { coins: { gt: 0 } },
        orderBy: { coins: 'desc' },
        take: 10,
        select: {
          userId: true,
          coins: true,
          level: true,
          totalXp: true,
          streakDays: true,
          user: {
            select: {
              name: true,
              email: true,
              image: true,
            },
          },
        },
      }),
    ]);

    return {
      success: true,
      config: currentConfig,
      stats: {
        totalCoinsInCirculation: aggregate._sum.coins || 0,
        averageCoinsPerActiveUser: Math.round(aggregate._avg.coins || 0),
        maxCoinsHeldBySingleUser: aggregate._max.coins || 0,
        usersCountWithCoins,
      },
      topHolders: topHolders.map((entry) => ({
        userId: entry.userId,
        userName: entry.user?.name || 'Anonyme',
        userEmail: entry.user?.email || null,
        userImage: entry.user?.image || null,
        level: entry.level,
        totalXp: entry.totalXp,
        streakDays: entry.streakDays,
        coins: entry.coins,
      })),
    };
  }

  /**
   * Met à jour les règles économiques d'attribution des pièces en temps réel.
   */
  @Patch('config')
  async updateCoinsConfig(
    @Body() body: UpdateCoinsConfigDto,
    @Session() session?: UserSession,
  ) {
    let currentConfig: CoinsEconomyConfig = DEFAULT_COINS_ECONOMY_CONFIG;
    try {
      const cached = await this.redisService.get<CoinsEconomyConfig>(
        REDIS_COINS_CONFIG_KEY,
      );
      if (cached && typeof cached === 'object') {
        currentConfig = { ...DEFAULT_COINS_ECONOMY_CONFIG, ...cached };
      }
    } catch {
      // Ignorer
    }

    const updatedConfig: CoinsEconomyConfig = {
      enabled:
        typeof body.enabled === 'boolean'
          ? body.enabled
          : currentConfig.enabled,
      levelUpCoinsMultiplier:
        typeof body.levelUpCoinsMultiplier === 'number' &&
        body.levelUpCoinsMultiplier >= 0
          ? body.levelUpCoinsMultiplier
          : currentConfig.levelUpCoinsMultiplier,
      streakBonus7:
        typeof body.streakBonus7 === 'number' && body.streakBonus7 >= 0
          ? body.streakBonus7
          : currentConfig.streakBonus7,
      streakBonus14:
        typeof body.streakBonus14 === 'number' && body.streakBonus14 >= 0
          ? body.streakBonus14
          : currentConfig.streakBonus14,
      streakBonus30:
        typeof body.streakBonus30 === 'number' && body.streakBonus30 >= 0
          ? body.streakBonus30
          : currentConfig.streakBonus30,
      xpPerCoinRatio:
        typeof body.xpPerCoinRatio === 'number' && body.xpPerCoinRatio >= 100
          ? body.xpPerCoinRatio
          : currentConfig.xpPerCoinRatio,
      ugcDailyCoinsCap:
        typeof body.ugcDailyCoinsCap === 'number' && body.ugcDailyCoinsCap >= 0
          ? body.ugcDailyCoinsCap
          : currentConfig.ugcDailyCoinsCap,
      ugcPlaysPerCoin:
        typeof body.ugcPlaysPerCoin === 'number' && body.ugcPlaysPerCoin >= 1
          ? body.ugcPlaysPerCoin
          : currentConfig.ugcPlaysPerCoin,
      ugcCooldownHours:
        typeof body.ugcCooldownHours === 'number' && body.ugcCooldownHours >= 0
          ? body.ugcCooldownHours
          : currentConfig.ugcCooldownHours,
      ugcMaxCoinsPerDeck:
        typeof body.ugcMaxCoinsPerDeck === 'number' &&
        body.ugcMaxCoinsPerDeck >= 0
          ? body.ugcMaxCoinsPerDeck
          : currentConfig.ugcMaxCoinsPerDeck,
    };

    const saved = await this.redisService.set(
      REDIS_COINS_CONFIG_KEY,
      updatedConfig,
    );
    if (!saved) {
      this.logger.warn(
        '[Admin Coins] Redis indisponible : la configuration économique ne peut pas être persistée.',
      );
      throw new BadRequestException(
        'Le service de configuration temps réel (Redis) est temporairement indisponible.',
      );
    }

    this.logger.log(
      `⚙️ [Admin] Configuration économique des pièces mise à jour : ${JSON.stringify(updatedConfig)}`,
    );

    if (this.auditService && session?.user?.id) {
      await this.auditService.logAction({
        userId: session.user.id,
        userName: session.user.name,
        action: 'COINS_CONFIG_UPDATED',
        targetType: 'system_config',
        targetId: REDIS_COINS_CONFIG_KEY,
        details: { previous: currentConfig, next: updatedConfig },
      });
    }

    return {
      success: true,
      message: 'Configuration économique des Vola mise à jour avec succès.',
      config: updatedConfig,
    };
  }

  /**
   * Ajustement manuel atomique de pièces pour un compte joueur (crédit ou débit contrôlé).
   */
  @Post('adjust-user')
  async adjustUserCoins(
    @Body() body: AdjustUserCoinsDto,
    @Session() session?: UserSession,
  ) {
    const { userId, amount, reason } = body;

    if (!userId || typeof userId !== 'string') {
      throw new BadRequestException('userId requis');
    }
    if (
      typeof amount !== 'number' ||
      amount === 0 ||
      !Number.isInteger(amount)
    ) {
      throw new BadRequestException(
        'Le montant doit être un entier non nul (positif pour crédit, négatif pour débit).',
      );
    }
    if (!reason || typeof reason !== 'string' || reason.trim().length < 3) {
      throw new BadRequestException(
        'Un motif explicite est requis (au moins 3 caractères).',
      );
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const existingProgress = await tx.userProgress.findUnique({
        where: { userId },
        include: { user: { select: { name: true, email: true } } },
      });

      if (!existingProgress) {
        throw new NotFoundException(
          'Fiche de progression utilisateur introuvable.',
        );
      }

      const previousCoins = existingProgress.coins || 0;
      const targetCoins = Math.max(0, previousCoins + amount);

      const updated = await tx.userProgress.update({
        where: { userId },
        data: { coins: targetCoins },
      });

      return {
        existingProgress,
        previousCoins,
        updated,
      };
    });

    this.logger.warn(
      `⚖️ [Admin Coins Audit] Solde modifié pour ${result.existingProgress.user?.name || userId} : ` +
        `${result.previousCoins} -> ${result.updated.coins} (${amount > 0 ? '+' : ''}${amount} Vola). Motif : ${reason}`,
    );

    if (this.auditService && session?.user?.id) {
      await this.auditService.logAction({
        userId: session.user.id,
        userName: session.user.name,
        action: 'COINS_USER_ADJUSTED',
        targetType: 'user_progress',
        targetId: userId,
        targetLabel: result.existingProgress.user?.name || userId,
        reason,
        details: {
          previousCoins: result.previousCoins,
          newCoins: result.updated.coins,
          difference: amount,
        },
      });
    }

    return {
      success: true,
      message: `Solde de pièces ajusté avec succès : ${result.updated.coins} Vola.`,
      userId,
      previousCoins: result.previousCoins,
      newCoins: result.updated.coins,
      difference: amount,
      reason,
    };
  }
}
