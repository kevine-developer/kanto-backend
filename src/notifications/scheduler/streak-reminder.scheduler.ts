import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RedisService } from '../../redis/redis.service.js';
import { CACHE_TTL } from '../../common/constants/cache.constant.js';
import { NOT_BANNED_USER_WHERE } from '../../common/utils/user-visibility.util.js';
import { startOfUtcDay, toUtcDateKey } from '../../common/utils/date.util.js';
import { NotificationsService } from '../notifications.service.js';
import { NotificationCatalogService } from '../notification-catalog.service.js';

@Injectable()
export class StreakReminderScheduler {
  private readonly logger = new Logger(StreakReminderScheduler.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly notificationsService: NotificationsService,
    private readonly notificationCatalogService: NotificationCatalogService,
  ) {}

  /**
   * Cron quotidien exécuté à 17:00 UTC (20:00 heure de Madagascar).
   * Rappelle aux membres ayant une série active (>= 2 jours) qui ne se sont pas
   * encore connectés aujourd'hui de valider une lecture ou un quiz avant minuit.
   */
  @Cron('0 17 * * *', { name: 'streak-risk-reminder', timeZone: 'UTC' })
  async handleDailyCron(): Promise<void> {
    const lockKey = 'scheduler_lock:streak_risk_reminder';
    const acquired = await this.redisService.setNx(
      lockKey,
      'locked',
      CACHE_TTL.MEDIUM,
    );
    if (!acquired) {
      return;
    }

    try {
      const sentCount = await this.runStreakRiskCheck();
      if (sentCount > 0) {
        this.logger.log(
          `🔥 [StreakReminder] ${sentCount} rappel(s) de maintien de série envoyé(s).`,
        );
      }
    } catch (err: unknown) {
      this.logger.error(
        `❌ [StreakReminder] Erreur lors du contrôle des séries : ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      await this.redisService.del(lockKey);
    }
  }

  async runStreakRiskCheck(): Promise<number> {
    const enabledCheck = await this.notificationCatalogService.resolveTemplate(
      'STREAK_RISK_REMINDER',
      { streakDays: 2 },
    );
    if (!enabledCheck) {
      return 0;
    }

    const now = new Date();
    const todayUtcStart = startOfUtcDay(now);
    const yesterdayUtcStart = new Date(
      todayUtcStart.getTime() - 24 * 60 * 60 * 1000,
    );
    const todayStr = toUtcDateKey(todayUtcStart);

    let sentCount = 0;
    const batchSize = 500;
    let cursorUserId: string | undefined;
    const templateCache = new Map<
      number,
      Awaited<ReturnType<NotificationCatalogService['resolveTemplate']>>
    >();

    // Pagination par curseur pour couvrir tous les utilisateurs à risque (pas de plafond à 500)
    while (true) {
      const atRiskProgress = await this.prisma.userProgress.findMany({
        where: {
          streakDays: { gte: 2 },
          lastLoginDate: {
            gte: yesterdayUtcStart,
            lt: todayUtcStart,
          },
          // Inclut aussi les comptes sans pushToken pour garantir la notification in-app (cloche) ;
          // NotificationsService.createNotification n'envoie le push Expo que si pushToken est présent.
          user: {
            ...NOT_BANNED_USER_WHERE,
          },
        },
        select: {
          userId: true,
          streakDays: true,
        },
        orderBy: { userId: 'asc' },
        take: batchSize,
        ...(cursorUserId
          ? { cursor: { userId: cursorUserId }, skip: 1 }
          : {}),
      });

      if (atRiskProgress.length === 0) break;

      for (const entry of atRiskProgress) {
        const dedupeKey = `streak_risk_sent:${entry.userId}:${todayStr}`;
        const alreadySent = await this.redisService.get(dedupeKey);
        if (alreadySent) continue;

        let copy = templateCache.get(entry.streakDays);
        if (copy === undefined) {
          copy = await this.notificationCatalogService.resolveTemplate(
            'STREAK_RISK_REMINDER',
            { streakDays: entry.streakDays },
          );
          templateCache.set(entry.streakDays, copy);
        }
        if (!copy) return sentCount;

        try {
          await this.notificationsService.createNotification({
            userId: entry.userId,
            isBroadcast: false,
            titleMg: copy.titleMg,
            titleFr: copy.titleFr,
            messageMg: copy.messageMg,
            messageFr: copy.messageFr,
            category: copy.category,
            badgeText: copy.badgeText,
            badgeType: copy.badgeType,
            iconName: copy.iconName,
            iconColor: copy.iconColor,
            targetRoute: copy.targetRoute,
            idempotencyKey: `streak_risk_${entry.userId}_${todayStr}`,
          });
          await this.redisService.set(dedupeKey, '1', 86400);
          sentCount++;
        } catch (err) {
          this.logger.warn(
            `⚠️ [StreakReminder] Échec rappel pour ${entry.userId} : ${err instanceof Error ? err.message : String(err)}`,
          );
        }
      }

      if (atRiskProgress.length < batchSize) break;
      cursorUserId = atRiskProgress[atRiskProgress.length - 1].userId;
    }

    return sentCount;
  }
}
