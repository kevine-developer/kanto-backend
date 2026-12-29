import { Injectable, Logger, Optional } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RedisService } from '../../redis/redis.service.js';
import { CACHE_TTL } from '../../common/constants/cache.constant.js';
import { NotificationsService } from '../../notifications/notifications.service.js';
import { NotificationCatalogService } from '../../notifications/notification-catalog.service.js';
import { EventStatus } from '../../../generated/prisma/client.js';

@Injectable()
export class EventLifecycleScheduler {
  private readonly logger = new Logger(EventLifecycleScheduler.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly notificationsService: NotificationsService,
    @Optional()
    private readonly notificationCatalogService?: NotificationCatalogService,
  ) {}

  /**
   * Tâche d'arrière-plan exécutée toutes les 15 minutes.
   * Gère les transitions automatiques de cycle de vie (Activation, Clôture)
   * et les rappels aux participants inscrits.
   */
  @Cron('*/15 * * * *', { name: 'event-lifecycle-check', timeZone: 'UTC' })
  async handleLifecycleCron(): Promise<void> {
    const lockKey = 'scheduler_lock:event_lifecycle';
    const acquired = await this.redisService.setNx(
      lockKey,
      'locked',
      CACHE_TTL.TEN_MINUTES,
    );
    if (!acquired) {
      this.logger.debug(
        '⏳ [EventScheduler] Un autre nœud traite déjà le cycle de vie des événements.',
      );
      return;
    }

    try {
      await this.activateScheduledEvents();
      await this.completeFinishedEvents();
      await this.sendUpcomingReminders();
    } catch (err: unknown) {
      this.logger.error(
        `❌ [EventScheduler] Erreur cycle de vie : ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      await this.redisService.del(lockKey);
    }
  }

  /**
   * 1. Active les événements planifiés arrivés à date de début.
   */
  private async activateScheduledEvents(): Promise<number> {
    const now = new Date();
    const toActivate = await this.prisma.event.findMany({
      where: {
        status: EventStatus.SCHEDULED,
        startDate: { lte: now },
      },
      include: {
        participations: { select: { userId: true } },
      },
    });

    for (const event of toActivate) {
      await this.prisma.event.update({
        where: { id: event.id },
        data: { status: EventStatus.ACTIVE },
      });

      this.logger.log(
        `🚀 [EventScheduler] Événement activé automatiquement : ${event.id} (${event.slug})`,
      );

      // Notification de démarrage aux inscrits
      const startTpl = this.notificationCatalogService
        ? await this.notificationCatalogService.resolveTemplate(
            'EVENT_STARTED',
            {
              eventId: event.id,
              eventTitleFr: event.titleFr,
              eventTitleMg: event.titleMg,
            },
          )
        : null;
      if (this.notificationCatalogService && !startTpl) continue;

      for (const p of event.participations) {
        try {
          await this.notificationsService.createNotification({
            userId: p.userId,
            titleMg:
              startTpl?.titleMg || `Nanomboka ny hetsika « ${event.titleMg} »`,
            titleFr:
              startTpl?.titleFr ||
              `L’événement « ${event.titleFr} » est ouvert`,
            messageMg:
              startTpl?.messageMg ||
              `Efa misokatra ny hetsika « ${event.titleMg} ». Midira handray anjara dieny izao.`,
            messageFr:
              startTpl?.messageFr ||
              `Les épreuves de « ${event.titleFr} » viennent de démarrer. Entrez dans l’arène dès maintenant.`,
            category: startTpl?.category || 'game',
            badgeText: startTpl?.badgeText || 'Nanomboka',
            badgeType: startTpl?.badgeType || 'new',
            iconName: startTpl?.iconName || 'play-outline',
            iconColor: startTpl?.iconColor || '#4A6741',
            targetRoute:
              startTpl?.targetRoute || `/(screens)/events/${event.id}`,
            isBroadcast: false,
            idempotencyKey: `event_started_${event.id}_${p.userId}`,
          });
        } catch (err) {
          this.logger.warn(
            `[EventScheduler] Notification ouverture ignorée pour ${p.userId} : ${err instanceof Error ? err.message : String(err)}`,
          );
        }
      }
    }

    return toActivate.length;
  }

  /**
   * 2. Clôture les événements actifs arrivés à date de fin et notifie les participants des résultats.
   */
  private async completeFinishedEvents(): Promise<number> {
    const now = new Date();
    const toComplete = await this.prisma.event.findMany({
      where: {
        status: EventStatus.ACTIVE,
        endDate: { lte: now },
      },
      include: {
        participations: { select: { userId: true } },
      },
    });

    for (const event of toComplete) {
      await this.prisma.event.update({
        where: { id: event.id },
        data: { status: EventStatus.COMPLETED },
      });

      this.logger.log(
        `🏁 [EventScheduler] Événement clôturé automatiquement : ${event.id} (${event.slug})`,
      );

      const endTpl = this.notificationCatalogService
        ? await this.notificationCatalogService.resolveTemplate(
            'EVENT_COMPLETED_RESULTS',
            {
              eventId: event.id,
              eventTitleFr: event.titleFr,
              eventTitleMg: event.titleMg,
            },
          )
        : null;
      if (this.notificationCatalogService && !endTpl) continue;

      for (const p of event.participations) {
        try {
          await this.notificationsService.createNotification({
            userId: p.userId,
            titleMg:
              endTpl?.titleMg || 'Nifarana ny hetsika : jereo ny vokatra',
            titleFr:
              endTpl?.titleFr || `Résultats disponibles : ${event.titleFr}`,
            messageMg:
              endTpl?.messageMg ||
              `Nifarana ny hetsika « ${event.titleMg} ». Jereo ny filaharana sy ny vokatra azonao.`,
            messageFr:
              endTpl?.messageFr ||
              `L’événement « ${event.titleFr} » est terminé. Consultez le classement final et vos résultats.`,
            category: endTpl?.category || 'game',
            badgeText: endTpl?.badgeText || 'Vokatra',
            badgeType: endTpl?.badgeType || 'info',
            iconName: endTpl?.iconName || 'trophy-outline',
            iconColor: endTpl?.iconColor || '#4A6741',
            targetRoute: endTpl?.targetRoute || `/(screens)/events/${event.id}`,
            isBroadcast: false,
            idempotencyKey: `event_completed_${event.id}_${p.userId}`,
          });
        } catch (err) {
          this.logger.warn(
            `[EventScheduler] Notification clôture ignorée pour ${p.userId} : ${err instanceof Error ? err.message : String(err)}`,
          );
        }
      }
    }

    return toComplete.length;
  }

  /**
   * 3. Rappel préventif 24h avant le début aux inscrits.
   */
  private async sendUpcomingReminders(): Promise<void> {
    const now = new Date();
    const in24h = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const upcomingEvents = await this.prisma.event.findMany({
      where: {
        status: { in: [EventStatus.PUBLISHED, EventStatus.SCHEDULED] },
        startDate: { gt: now, lte: in24h },
      },
      include: {
        participations: { select: { userId: true } },
      },
    });

    for (const event of upcomingEvents) {
      const metadata = (event.metadata as any) || {};
      if (metadata.reminder24hSent) continue;

      const upcomingTpl = this.notificationCatalogService
        ? await this.notificationCatalogService.resolveTemplate(
            'EVENT_UPCOMING_24H',
            {
              eventId: event.id,
              eventTitleFr: event.titleFr,
              eventTitleMg: event.titleMg,
            },
          )
        : null;

      if (!this.notificationCatalogService || upcomingTpl) {
        for (const p of event.participations) {
          try {
            await this.notificationsService.createNotification({
              userId: p.userId,
              titleMg: upcomingTpl?.titleMg || 'Hetsika manomboka rahampitso',
              titleFr:
                upcomingTpl?.titleFr || `Événement demain : ${event.titleFr}`,
              messageMg:
                upcomingTpl?.messageMg ||
                `Rahampitso no manomboka ny hetsika « ${event.titleMg} ». Miomana handray anjara.`,
              messageFr:
                upcomingTpl?.messageFr ||
                `L’événement « ${event.titleFr} » débute dans moins de 24h. Préparez votre participation.`,
              category: upcomingTpl?.category || 'community',
              badgeText: upcomingTpl?.badgeText || 'Rahampitso',
              badgeType: upcomingTpl?.badgeType || 'info',
              iconName: upcomingTpl?.iconName || 'time-outline',
              iconColor: upcomingTpl?.iconColor || '#C58B38',
              targetRoute:
                upcomingTpl?.targetRoute || `/(screens)/events/${event.id}`,
              isBroadcast: false,
              idempotencyKey: `event_24h_${event.id}_${p.userId}`,
            });
          } catch (err) {
            this.logger.warn(
              `[EventScheduler] Notification J-1 ignorée pour ${p.userId} : ${err instanceof Error ? err.message : String(err)}`,
            );
          }
        }
      }

      await this.prisma.event.update({
        where: { id: event.id },
        data: {
          metadata: { ...metadata, reminder24hSent: true },
        },
      });
    }
  }
}
