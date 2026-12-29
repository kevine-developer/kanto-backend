import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RedisService } from '../../redis/redis.service.js';
import { CACHE_TTL } from '../../common/constants/cache.constant.js';
import { NOT_BANNED_USER_WHERE } from '../../common/utils/user-visibility.util.js';
import { toUtcDateKey } from '../../common/utils/date.util.js';
import { NotificationsService } from '../notifications.service.js';
import { NotificationCatalogService } from '../notification-catalog.service.js';

@Injectable()
export class LearningReviewReminderScheduler {
  private readonly logger = new Logger(LearningReviewReminderScheduler.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly notificationsService: NotificationsService,
    private readonly notificationCatalogService: NotificationCatalogService,
  ) {}

  /**
   * Cron quotidien exécuté à 15:30 UTC (18:30 heure de Madagascar).
   * Prévient les apprenants ayant au moins une notion SRS arrivée à échéance.
   */
  @Cron('30 15 * * *', {
    name: 'learning-srs-review-reminder',
    timeZone: 'UTC',
  })
  async handleDailyCron(): Promise<void> {
    const lockKey = 'scheduler_lock:learning_srs_review_reminder';
    const acquired = await this.redisService.setNx(
      lockKey,
      'locked',
      CACHE_TTL.MEDIUM,
    );
    if (!acquired) {
      return;
    }

    try {
      const sentCount = await this.runLearningReviewReminders();
      if (sentCount > 0) {
        this.logger.log(
          `📚 [LearningReviewReminder] ${sentCount} rappel(s) de révision SRS envoyé(s).`,
        );
      }
    } catch (err: unknown) {
      this.logger.error(
        `❌ [LearningReviewReminder] Erreur lors du scan SRS : ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      await this.redisService.del(lockKey);
    }
  }

  async runLearningReviewReminders(): Promise<number> {
    const enabledCheck = await this.notificationCatalogService.resolveTemplate(
      'LEARNING_SRS_REVIEW',
      { dueCount: 1 },
    );
    if (!enabledCheck) {
      return 0;
    }

    const now = new Date();
    const todayStr = toUtcDateKey(now);

    const groupedDue = await this.prisma.userReviewItem.groupBy({
      by: ['userId'],
      where: {
        nextReviewDue: { lte: now },
        user: {
          pushToken: { not: null },
          ...NOT_BANNED_USER_WHERE,
        },
      },
      _count: { id: true },
      orderBy: {
        _count: { id: 'desc' },
      },
      take: 500,
    });

    let sentCount = 0;

    for (const row of groupedDue) {
      const dueCount = row._count?.id || 0;
      if (dueCount <= 0) continue;

      const dedupeKey = `srs_due_sent:${row.userId}:${todayStr}`;
      const alreadySent = await this.redisService.get(dedupeKey);
      if (alreadySent) continue;

      const copy = await this.notificationCatalogService.resolveTemplate(
        'LEARNING_SRS_REVIEW',
        { dueCount },
      );
      if (!copy) break;

      try {
        await this.notificationsService.createNotification({
          userId: row.userId,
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
          idempotencyKey: `srs_due_${row.userId}_${todayStr}`,
        });
        await this.redisService.set(dedupeKey, '1', 86400);
        sentCount++;
      } catch (err) {
        this.logger.warn(
          `⚠️ [LearningReviewReminder] Échec envoi pour ${row.userId} : ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    return sentCount;
  }
}
