import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsService } from './notifications.service.js';
import { NotificationCatalogService } from './notification-catalog.service.js';
import { EventNotificationService } from './event-notification.service.js';
import { VipExpirationScheduler } from './scheduler/vip-expiration.scheduler.js';
import { StreakReminderScheduler } from './scheduler/streak-reminder.scheduler.js';
import { LearningReviewReminderScheduler } from './scheduler/learning-review-reminder.scheduler.js';

@Module({
  imports: [PrismaModule],
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    NotificationCatalogService,
    EventNotificationService,
    VipExpirationScheduler,
    StreakReminderScheduler,
    LearningReviewReminderScheduler,
  ],
  exports: [
    NotificationsService,
    NotificationCatalogService,
    EventNotificationService,
    VipExpirationScheduler,
  ],
})
export class NotificationsModule {}
