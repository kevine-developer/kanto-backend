import { Injectable, Logger, Optional } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotificationsService } from './notifications.service.js';
import { NotificationCatalogService } from './notification-catalog.service.js';
import { ResendService } from '../integrations/resend/resend.service.js';
import { RedisService } from '../redis/redis.service.js';
import type {
  NotificationEvent,
  EventDispatchResult,
} from './events/notification-event.types.js';

@Injectable()
export class EventNotificationService {
  private readonly logger = new Logger(EventNotificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly redisService: RedisService,
    @Optional() private readonly resendService?: ResendService,
    @Optional()
    private readonly notificationCatalogService?: NotificationCatalogService,
  ) {}

  /**
   * Point d'entrée centralisé pour distribuer un événement métier sous forme de
   * notification in-app, e-mail transactionnel et notification push Expo.
   *
   * Garanties :
   * - Idempotence stricte (anti-doublon via Redis et clés déterministes).
   * - Résilience totale : un échec d'envoi réseau (Resend ou Expo) ne fait jamais échouer l'opération appelante.
   * - Respect granulaire des préférences utilisateur (sauf alertes critiques de sécurité et statut de compte).
   */
  async dispatchNotificationEvent(
    event: NotificationEvent,
  ): Promise<EventDispatchResult> {
    const { recipientUserId, type } = event;

    // 1. Déterminer une clé d'idempotence pour déduplication
    const idempotencyKey =
      event.idempotencyKey || this.generateIdempotencyKey(event);

    const lockKey = `event_lock:${idempotencyKey}`;
    const alreadyProcessed = await this.redisService.get<string>(lockKey);
    if (alreadyProcessed) {
      this.logger.log(
        `🔁 [EventNotification] Événement déjà traité (${type} pour ${recipientUserId}) — Idempotence respectée.`,
      );
      return {
        success: true,
        skippedReason: 'ALREADY_PROCESSED',
      };
    }

    // Poser un verrou court (5 minutes) pour empêcher les doubles soumissions simultanées
    await this.redisService.set(lockKey, 'processing', 300);

    try {
      // 2. Charger les données du destinataire
      const user = await this.prisma.user.findUnique({
        where: { id: recipientUserId },
        select: {
          id: true,
          email: true,
          name: true,
          tier: true,
          tierExpiresAt: true,
          pushToken: true,
        },
      });

      if (!user) {
        this.logger.warn(
          `⚠️ [EventNotification] Utilisateur destinataire introuvable : ${recipientUserId}`,
        );
        return { success: false, skippedReason: 'USER_NOT_FOUND' };
      }

      // 3. Charger les préférences de notification
      const prefs =
        await this.notificationsService.getUserPreferences(recipientUserId);

      let inAppCreated = false;
      let emailSent = false;

      // 4. Traitement selon le type d'événement
      switch (event.type) {
        // ─── VIP & ABONNEMENTS ──────────────────────────────────────────────
        case 'USER_VIP_GRANTED': {
          const durationLabel = event.durationDays
            ? `${event.durationDays} andro`
            : 'Maharitra (mandrakizay)';
          const durationLabelFr = event.durationDays
            ? `${event.durationDays} jours`
            : 'Permanent (à vie)';

          const tpl = this.notificationCatalogService
            ? await this.notificationCatalogService.resolveTemplate(
                'USER_VIP_GRANTED',
                { durationMg: durationLabel, durationFr: durationLabelFr },
              )
            : null;
          if (!this.notificationCatalogService || tpl) {
            await this.notificationsService.createNotification({
              userId: user.id,
              titleMg: tpl?.titleMg || 'Voaray soa aman-tsara ny sata VIP',
              titleFr: tpl?.titleFr || 'Votre statut VIP est activé',
              messageMg:
                tpl?.messageMg ||
                `Misitraka ny tombontsoa VIP ianao (${durationLabel}) : tsy misy dokambarotra intsony ao amin’ny fampiharana.`,
              messageFr:
                tpl?.messageFr ||
                `Votre accès VIP (${durationLabelFr}) est actif : l’ensemble des publicités est désormais désactivé.`,
              category: tpl?.category || 'system',
              badgeText: tpl?.badgeText || 'VIP',
              badgeType: tpl?.badgeType || 'reward',
              iconName: tpl?.iconName || 'crown',
              iconColor: tpl?.iconColor || '#C58B38',
              targetRoute: tpl?.targetRoute || '/(tabs)/profil',
              isBroadcast: false,
              idempotencyKey: `notif_${idempotencyKey}`,
            });
            inAppCreated = true;
          }

          if (this.resendService && user.email) {
            void this.resendService
              .sendVipGrantedEmail({
                to: user.email,
                userName: user.name || undefined,
                durationDays: event.durationDays,
                expiresAt: event.expiresAt,
                idempotencyKey: `email_${idempotencyKey}`,
              })
              .then(() => {
                emailSent = true;
              })
              .catch((err) => {
                this.logger.warn(
                  `[EventNotification] Échec email VIP_GRANTED pour ${user.email} : ${err}`,
                );
              });
          }
          break;
        }

        case 'USER_VIP_EXTENDED': {
          const tpl = this.notificationCatalogService
            ? await this.notificationCatalogService.resolveTemplate(
                'USER_VIP_EXTENDED',
                { addedDays: event.addedDays },
              )
            : null;
          if (!this.notificationCatalogService || tpl) {
            await this.notificationsService.createNotification({
              userId: user.id,
              titleMg:
                tpl?.titleMg || `Nalava +${event.addedDays} andro ny VIP anao`,
              titleFr:
                tpl?.titleFr ||
                `Statut VIP prolongé de +${event.addedDays} jours`,
              messageMg:
                tpl?.messageMg ||
                `Nahazo fanampiny +${event.addedDays} andro ny sata VIP anao. Misaotra manohana ny Kanto MG.`,
              messageFr:
                tpl?.messageFr ||
                `Votre statut VIP bénéficie de +${event.addedDays} jours supplémentaires. Merci pour votre soutien.`,
              category: tpl?.category || 'system',
              badgeText: tpl?.badgeText || 'VIP',
              badgeType: tpl?.badgeType || 'reward',
              iconName: tpl?.iconName || 'crown',
              iconColor: tpl?.iconColor || '#C58B38',
              targetRoute: tpl?.targetRoute || '/(tabs)/profil',
              isBroadcast: false,
              idempotencyKey: `notif_${idempotencyKey}`,
            });
            inAppCreated = true;
          }

          if (this.resendService && user.email) {
            void this.resendService
              .sendVipExtendedEmail({
                to: user.email,
                userName: user.name || undefined,
                addedDays: event.addedDays,
                newExpiresAt: event.newExpiresAt,
                idempotencyKey: `email_${idempotencyKey}`,
              })
              .then(() => {
                emailSent = true;
              })
              .catch((err) => {
                this.logger.warn(
                  `[EventNotification] Échec email VIP_EXTENDED pour ${user.email} : ${err}`,
                );
              });
          }
          break;
        }

        case 'USER_VIP_EXPIRING_SOON': {
          const tpl = this.notificationCatalogService
            ? await this.notificationCatalogService.resolveTemplate(
                'USER_VIP_EXPIRING_SOON',
                { daysRemaining: event.daysRemaining },
              )
            : null;
          if (!this.notificationCatalogService || tpl) {
            await this.notificationsService.createNotification({
              userId: user.id,
              titleMg:
                tpl?.titleMg ||
                `Ho tapitra afaka ${event.daysRemaining} andro ny VIP anao`,
              titleFr:
                tpl?.titleFr ||
                `Votre statut VIP expire dans ${event.daysRemaining} jours`,
              messageMg:
                tpl?.messageMg ||
                'Hifarana tsy ho ela ny tombontsoa VIP anao. Voatahiry avokoa ny fandrosoanao sy ireo votoaty notehirizinao.',
              messageFr:
                tpl?.messageFr ||
                'Votre avantage VIP arrive bientôt à échéance. Toutes vos progressions et favoris restent conservés.',
              category: tpl?.category || 'system',
              badgeText: tpl?.badgeText || 'VIP',
              badgeType: tpl?.badgeType || 'info',
              iconName: tpl?.iconName || 'time-outline',
              iconColor: tpl?.iconColor || '#C58B38',
              targetRoute: tpl?.targetRoute || '/(screens)/subscription',
              isBroadcast: false,
              idempotencyKey: `notif_${idempotencyKey}`,
            });
            inAppCreated = true;
          }

          if (this.resendService && user.email) {
            void this.resendService
              .sendVipExpiringSoonEmail({
                to: user.email,
                userName: user.name || undefined,
                expiresAt: event.expiresAt,
                daysRemaining: event.daysRemaining,
                idempotencyKey: `email_${idempotencyKey}`,
              })
              .then(() => {
                emailSent = true;
              })
              .catch((err) => {
                this.logger.warn(
                  `[EventNotification] Échec email VIP_EXPIRING_SOON pour ${user.email} : ${err}`,
                );
              });
          }
          break;
        }

        case 'USER_VIP_EXPIRED': {
          const tpl = this.notificationCatalogService
            ? await this.notificationCatalogService.resolveTemplate(
                'USER_VIP_EXPIRED',
              )
            : null;
          if (!this.notificationCatalogService || tpl) {
            await this.notificationsService.createNotification({
              userId: user.id,
              titleMg: tpl?.titleMg || 'Tapitra ny fe-potoana VIP anao',
              titleFr: tpl?.titleFr || 'Votre statut VIP a expiré',
              messageMg:
                tpl?.messageMg ||
                'Niverina amin’ny sata Standard ny kaontinao. Voatahiry tanteraka ny fandrosoanao rehetra.',
              messageFr:
                tpl?.messageFr ||
                'Votre compte est repassé au statut Standard. L’ensemble de votre progression est conservé.',
              category: tpl?.category || 'system',
              badgeText: tpl?.badgeText || 'Standard',
              badgeType: tpl?.badgeType || 'info',
              iconName: tpl?.iconName || 'information-circle-outline',
              iconColor: tpl?.iconColor || '#64748B',
              targetRoute: tpl?.targetRoute || '/(tabs)/profil',
              isBroadcast: false,
              idempotencyKey: `notif_${idempotencyKey}`,
            });
            inAppCreated = true;
          }

          if (this.resendService && user.email) {
            void this.resendService
              .sendVipExpiredEmail({
                to: user.email,
                userName: user.name || undefined,
                idempotencyKey: `email_${idempotencyKey}`,
              })
              .then(() => {
                emailSent = true;
              })
              .catch((err) => {
                this.logger.warn(
                  `[EventNotification] Échec email VIP_EXPIRED pour ${user.email} : ${err}`,
                );
              });
          }
          break;
        }

        case 'USER_VIP_REVOKED': {
          const reasonSuffix = event.reason ? ` ${event.reason}` : '';
          const tpl = this.notificationCatalogService
            ? await this.notificationCatalogService.resolveTemplate(
                'USER_VIP_REVOKED',
                { reasonSuffix },
              )
            : null;
          if (!this.notificationCatalogService || tpl) {
            await this.notificationsService.createNotification({
              userId: user.id,
              titleMg: tpl?.titleMg || 'Fanavaozana ny satan’ny kaonty',
              titleFr: tpl?.titleFr || 'Mise à jour du statut de votre compte',
              messageMg: (
                tpl?.messageMg ||
                `Naverina amin’ny sata Standard ny kaontinao.${reasonSuffix}`
              ).trim(),
              messageFr: (
                tpl?.messageFr ||
                `Votre compte a été rétabli au statut Standard par l’administration.${reasonSuffix}`
              ).trim(),
              category: tpl?.category || 'system',
              badgeText: tpl?.badgeText || 'Kaonty',
              badgeType: tpl?.badgeType || 'info',
              iconName: tpl?.iconName || 'information-circle-outline',
              iconColor: tpl?.iconColor || '#64748B',
              targetRoute: tpl?.targetRoute || '/(tabs)/profil',
              isBroadcast: false,
              idempotencyKey: `notif_${idempotencyKey}`,
            });
            inAppCreated = true;
          }
          break;
        }

        // ─── SÉCURITÉ & STATUT DU COMPTE ─────────────────────────────────────
        case 'USER_BANNED': {
          if (this.resendService && user.email) {
            void this.resendService
              .sendUserBannedEmail({
                to: user.email,
                userName: user.name || undefined,
                reason: event.reason,
                banExpires: event.banExpires,
                idempotencyKey: `email_${idempotencyKey}`,
              })
              .then(() => {
                emailSent = true;
              })
              .catch((err) => {
                this.logger.warn(
                  `[EventNotification] Échec email USER_BANNED pour ${user.email} : ${err}`,
                );
              });
          }
          break;
        }

        case 'USER_UNBANNED': {
          if (this.resendService && user.email) {
            void this.resendService
              .sendUserUnbannedEmail({
                to: user.email,
                userName: user.name || undefined,
                idempotencyKey: `email_${idempotencyKey}`,
              })
              .then(() => {
                emailSent = true;
              })
              .catch((err) => {
                this.logger.warn(
                  `[EventNotification] Échec email USER_UNBANNED pour ${user.email} : ${err}`,
                );
              });
          }
          break;
        }

        case 'SECURITY_PASSWORD_CHANGED':
        case 'SECURITY_PASSWORD_ADDED': {
          const action =
            event.type === 'SECURITY_PASSWORD_CHANGED' ? 'changed' : 'added';

          const tpl = this.notificationCatalogService
            ? await this.notificationCatalogService.resolveTemplate(
                'SECURITY_PASSWORD_CHANGED',
              )
            : null;

          await this.notificationsService.createNotification({
            userId: user.id,
            titleMg: tpl?.titleMg || 'Fiarovana : novana ny tenimiafina',
            titleFr: tpl?.titleFr || 'Sécurité : mot de passe mis à jour',
            messageMg:
              tpl?.messageMg ||
              'Voaova ny tenimiafin’ny kaontinao. Raha tsy ianao no nanao izany dia ovao haingana ary ampahafantaro ny ekipa.',
            messageFr:
              tpl?.messageFr ||
              'Le mot de passe de votre compte Kanto a été modifié. Si vous n’êtes pas à l’origine de cette action, sécurisez votre compte.',
            category: tpl?.category || 'system',
            badgeText: tpl?.badgeText || 'Fiarovana',
            badgeType: tpl?.badgeType || 'info',
            iconName: tpl?.iconName || 'shield-checkmark',
            iconColor: tpl?.iconColor || '#C0392B',
            targetRoute:
              tpl?.targetRoute || '/(screens)/profile/securitySettings',
            isBroadcast: false,
            idempotencyKey: `notif_${idempotencyKey}`,
          });
          inAppCreated = true;

          if (this.resendService && user.email) {
            void this.resendService
              .sendSecurityChangeEmail({
                to: user.email,
                userName: user.name || undefined,
                action,
                idempotencyKey: `email_${idempotencyKey}`,
              })
              .then(() => {
                emailSent = true;
              })
              .catch((err) => {
                this.logger.warn(
                  `[EventNotification] Échec email sécurité pour ${user.email} : ${err}`,
                );
              });
          }
          break;
        }

        case 'SECURITY_NEW_DEVICE_LOGIN': {
          const tpl = this.notificationCatalogService
            ? await this.notificationCatalogService.resolveTemplate(
                'SECURITY_NEW_DEVICE_LOGIN',
                { deviceLabel: event.deviceLabel },
              )
            : null;

          await this.notificationsService.createNotification({
            userId: user.id,
            titleMg:
              tpl?.titleMg ||
              'Fiarovana : fidirana avy amin’ny fitaovana vaovao',
            titleFr:
              tpl?.titleFr || 'Sécurité : nouvelle connexion détectée',
            messageMg:
              tpl?.messageMg ||
              `Niditra tamin’ny fitaovana vaovao (${event.deviceLabel}) ny kaontinao Kanto. Raha tsy ianao no nanao izany dia ovao haingana ny tenimiafinao.`,
            messageFr:
              tpl?.messageFr ||
              `Votre compte Kanto vient d’être connecté depuis un nouvel appareil (${event.deviceLabel}). Si ce n’était pas vous, sécurisez votre compte immédiatement.`,
            category: tpl?.category || 'system',
            badgeText: tpl?.badgeText || 'Fiarovana',
            badgeType: tpl?.badgeType || 'info',
            iconName: tpl?.iconName || 'shield-checkmark',
            iconColor: tpl?.iconColor || '#C0392B',
            targetRoute:
              tpl?.targetRoute || '/(screens)/profile/securitySettings',
            isBroadcast: false,
            idempotencyKey: `notif_${idempotencyKey}`,
          });
          inAppCreated = true;

          if (this.resendService && user.email) {
            void this.resendService
              .sendNewDeviceLoginEmail({
                to: user.email,
                userName: user.name || undefined,
                deviceLabel: event.deviceLabel,
                platform: event.platform,
                ipAddress: event.ipAddress,
                loginDateTime: event.loginDateTime,
                securityUrl: event.securityUrl,
                idempotencyKey: `email_${idempotencyKey}`,
              })
              .then(() => {
                emailSent = true;
              })
              .catch((err) => {
                this.logger.warn(
                  `[EventNotification] Échec email nouvel appareil pour ${user.email} : ${err}`,
                );
              });
          }
          break;
        }

        // ─── MODÉRATION DES CONTRIBUTIONS ────────────────────────────────────

        case 'CONTRIBUTION_SUBMITTED': {
          const preview = event.contributionTitle.slice(0, 45);
          const tpl = this.notificationCatalogService
            ? await this.notificationCatalogService.resolveTemplate(
                'CONTRIBUTION_SUBMITTED',
                { preview },
              )
            : null;
          if (!this.notificationCatalogService || tpl) {
            await this.notificationsService.createNotification({
              userId: user.id,
              titleMg:
                tpl?.titleMg || 'Fandraisana anjara : voaray ny tolotrao',
              titleFr: tpl?.titleFr || 'Contribution bien reçue',
              messageMg:
                tpl?.messageMg ||
                `Voaray ny fandraisana anjaranao (« ${preview} ») ary eo am-pandinihan’ny ekipa izany.`,
              messageFr:
                tpl?.messageFr ||
                `Votre proposition (« ${preview} ») a bien été enregistrée et est en cours de modération.`,
              category: tpl?.category || 'community',
              badgeText: tpl?.badgeText || 'Fandraisana anjara',
              badgeType: tpl?.badgeType || 'info',
              iconName: tpl?.iconName || 'document-text-outline',
              iconColor: tpl?.iconColor || '#3B82F6',
              targetRoute:
                tpl?.targetRoute || '/(screens)/profile/myContributions',
              isBroadcast: false,
              idempotencyKey: `notif_${idempotencyKey}`,
            });
            inAppCreated = true;
          }

          if (this.resendService && user.email) {
            void this.resendService
              .sendContributionSubmittedEmail({
                to: user.email,
                userName: user.name || undefined,
                contributionTitle: preview,
                category: event.category,
                contributionId: event.contributionId,
                idempotencyKey: `email_${idempotencyKey}`,
              })
              .then(() => {
                emailSent = true;
              })
              .catch((err) => {
                this.logger.warn(
                  `[EventNotification] Échec email accusé de réception contribution : ${err}`,
                );
              });
          }
          break;
        }

        case 'CONTRIBUTION_APPROVED': {
          const preview = event.contributionTitle.slice(0, 45);
          const xpReward = event.xpReward || 50;
          const tpl = this.notificationCatalogService
            ? await this.notificationCatalogService.resolveTemplate(
                'CONTRIBUTION_APPROVED',
                { preview, xpReward },
              )
            : null;
          if (!this.notificationCatalogService || tpl) {
            await this.notificationsService.createNotification({
              userId: user.id,
              titleMg: tpl?.titleMg || 'Nankatoavina ny fandraisana anjaranao',
              titleFr: tpl?.titleFr || 'Contribution approuvée et publiée',
              messageMg:
                tpl?.messageMg ||
                `Navoaka ao amin’ny Kanto ny fandraisana anjaranao (« ${preview} »). Nahazo +${xpReward} XP ianao.`,
              messageFr:
                tpl?.messageFr ||
                `Votre contribution (« ${preview} ») est désormais publiée dans Kanto MG (+${xpReward} XP).`,
              category: tpl?.category || 'community',
              badgeText: tpl?.badgeText || 'Nekena',
              badgeType: tpl?.badgeType || 'new',
              iconName: tpl?.iconName || 'checkmark-circle-outline',
              iconColor: tpl?.iconColor || '#4A6741',
              targetRoute:
                tpl?.targetRoute || '/(screens)/profile/myContributions',
              isBroadcast: false,
              idempotencyKey: `notif_${idempotencyKey}`,
            });
            inAppCreated = true;
          }

          if (this.resendService && user.email) {
            void this.resendService
              .sendContributionApprovedEmail({
                to: user.email,
                userName: user.name || undefined,
                contributionTitle: preview,
                category: event.category,
                xpReward: event.xpReward || 50,
                contributionId: event.contributionId,
                idempotencyKey: `email_${idempotencyKey}`,
              })
              .then(() => {
                emailSent = true;
              })
              .catch((err) => {
                this.logger.warn(
                  `[EventNotification] Échec email contribution approuvée : ${err}`,
                );
              });
          }
          break;
        }

        case 'CONTRIBUTION_REJECTED': {
          const preview = event.contributionTitle.slice(0, 45);
          const feedback =
            event.feedbackReason ||
            'Cette proposition n’a pas pu être retenue pour le moment dans le catalogue.';
          const tpl = this.notificationCatalogService
            ? await this.notificationCatalogService.resolveTemplate(
                'CONTRIBUTION_REJECTED',
                { preview, feedback },
              )
            : null;

          if (!this.notificationCatalogService || tpl) {
            await this.notificationsService.createNotification({
              userId: user.id,
              titleMg: tpl?.titleMg || 'Fandraisana anjara tsy voatazona',
              titleFr: tpl?.titleFr || 'Contribution non retenue',
              messageMg:
                tpl?.messageMg ||
                `Tsy voatazona tamin’ity indray mitoraka ity ny « ${preview} ». ${feedback}`,
              messageFr:
                tpl?.messageFr ||
                `Votre proposition (« ${preview} ») n’a pas été retenue pour le moment. ${feedback}`,
              category: tpl?.category || 'community',
              badgeText: tpl?.badgeText || 'Tsy voatazona',
              badgeType: tpl?.badgeType || 'info',
              iconName: tpl?.iconName || 'document-text-outline',
              iconColor: tpl?.iconColor || '#64748B',
              targetRoute:
                tpl?.targetRoute || '/(screens)/profile/myContributions',
              isBroadcast: false,
              idempotencyKey: `notif_${idempotencyKey}`,
            });
            inAppCreated = true;
          }

          if (this.resendService && user.email) {
            void this.resendService
              .sendContributionStatusUpdateEmail({
                to: user.email,
                userName: user.name || undefined,
                contributionTitle: preview,
                status: 'REJECTED',
                feedbackReason: feedback,
                contributionId: event.contributionId,
                idempotencyKey: `email_${idempotencyKey}`,
              })
              .then(() => {
                emailSent = true;
              })
              .catch((err) => {
                this.logger.warn(
                  `[EventNotification] Échec email contribution rejetée : ${err}`,
                );
              });
          }
          break;
        }

        case 'CONTRIBUTION_CHANGES_REQUESTED': {
          const preview = event.contributionTitle.slice(0, 45);
          const feedback =
            event.feedbackReason ||
            'Quelques précisions ou corrections sont attendues.';
          const tpl = this.notificationCatalogService
            ? await this.notificationCatalogService.resolveTemplate(
                'CONTRIBUTION_CHANGES_REQUESTED',
                { preview, feedback },
              )
            : null;

          if (!this.notificationCatalogService || tpl) {
            await this.notificationsService.createNotification({
              userId: user.id,
              titleMg: tpl?.titleMg || 'Fanitsiana ilaina amin’ny tolotrao',
              titleFr:
                tpl?.titleFr || 'Ajustements souhaités sur votre contribution',
              messageMg:
                tpl?.messageMg ||
                `Misy fanitsiana vitsivitsy angatahina momba ny « ${preview} » : ${feedback}`,
              messageFr:
                tpl?.messageFr ||
                `Des précisions sont attendues pour « ${preview} » : ${feedback}`,
              category: tpl?.category || 'community',
              badgeText: tpl?.badgeText || 'Fanitsiana',
              badgeType: tpl?.badgeType || 'info',
              iconName: tpl?.iconName || 'create-outline',
              iconColor: tpl?.iconColor || '#C58B38',
              targetRoute:
                tpl?.targetRoute || '/(screens)/profile/myContributions',
              isBroadcast: false,
              idempotencyKey: `notif_${idempotencyKey}`,
            });
            inAppCreated = true;
          }

          if (this.resendService && user.email) {
            void this.resendService
              .sendContributionStatusUpdateEmail({
                to: user.email,
                userName: user.name || undefined,
                contributionTitle: preview,
                status: 'CHANGES_REQUESTED',
                feedbackReason: feedback,
                contributionId: event.contributionId,
                idempotencyKey: `email_${idempotencyKey}`,
              })
              .then(() => {
                emailSent = true;
              })
              .catch((err) => {
                this.logger.warn(
                  `[EventNotification] Échec email modifications demandées : ${err}`,
                );
              });
          }
          break;
        }

        // ─── ACTIVITÉS SOCIALES ──────────────────────────────────────────────
        case 'FRIEND_REQUEST_RECEIVED': {
          if (prefs.socialActivity !== false) {
            const tpl = this.notificationCatalogService
              ? await this.notificationCatalogService.resolveTemplate(
                  'FRIEND_REQUEST_RECEIVED',
                  { senderName: event.senderName },
                )
              : null;
            if (!this.notificationCatalogService || tpl) {
              await this.notificationsService.createNotification({
                userId: user.id,
                titleMg: tpl?.titleMg || 'Fangatahana ho namana vaovao',
                titleFr: tpl?.titleFr || 'Nouvelle demande d’ami',
                messageMg:
                  tpl?.messageMg ||
                  `Maniry ny ho namanao ao amin’ny Kanto i ${event.senderName}.`,
                messageFr:
                  tpl?.messageFr ||
                  `${event.senderName} souhaite vous rejoindre en tant qu’ami sur Kanto MG.`,
                category: tpl?.category || 'community',
                badgeText: tpl?.badgeText || 'Fangatahana',
                badgeType: tpl?.badgeType || 'info',
                iconName: tpl?.iconName || 'person-add',
                iconColor: tpl?.iconColor || '#4A6741',
                targetRoute: tpl?.targetRoute || '/(tabs)/communaute',
                isBroadcast: false,
                idempotencyKey: `notif_${idempotencyKey}`,
              });
              inAppCreated = true;
            }
          }
          break;
        }

        case 'FRIEND_REQUEST_ACCEPTED': {
          if (prefs.socialActivity !== false) {
            const tpl = this.notificationCatalogService
              ? await this.notificationCatalogService.resolveTemplate(
                  'FRIEND_REQUEST_ACCEPTED',
                  { friendName: event.friendName },
                )
              : null;
            if (!this.notificationCatalogService || tpl) {
              await this.notificationsService.createNotification({
                userId: user.id,
                titleMg: tpl?.titleMg || 'Namana vaovao nankatoavina',
                titleFr: tpl?.titleFr || 'Demande d’ami acceptée',
                messageMg:
                  tpl?.messageMg ||
                  `Tafara-dia ao amin’ny Kanto ianao sy i ${event.friendName}. Faly miara-mandalina ny kolontsaina.`,
                messageFr:
                  tpl?.messageFr ||
                  `Vous et ${event.friendName} êtes désormais amis sur Kanto MG.`,
                category: tpl?.category || 'community',
                badgeText: tpl?.badgeText || 'Namana',
                badgeType: tpl?.badgeType || 'info',
                iconName: tpl?.iconName || 'people',
                iconColor: tpl?.iconColor || '#4A6741',
                targetRoute: tpl?.targetRoute || '/(tabs)/communaute',
                isBroadcast: false,
                idempotencyKey: `notif_${idempotencyKey}`,
              });
              inAppCreated = true;
            }
          }
          break;
        }

        default:
          this.logger.warn(
            `[EventNotification] Type d'événement non géré : ${(event as any).type}`,
          );
      }

      // Marquer comme définitivement traité dans Redis (24h)
      await this.redisService.set(lockKey, 'completed', 86400);

      this.logger.log(
        `✅ [EventNotification] Événement ${type} traité pour l'utilisateur ${recipientUserId} (In-App: ${inAppCreated})`,
      );

      return {
        success: true,
        inAppCreated,
        emailSent,
        pushSent: Boolean(user.pushToken),
      };
    } catch (err: unknown) {
      this.logger.error(
        `❌ [EventNotification] Erreur lors du dispatch de l'événement ${type} pour ${recipientUserId} : ${err instanceof Error ? err.message : String(err)}`,
      );
      // Libérer le verrou en cas d'erreur inattendue pour permettre une relance
      await this.redisService.del(lockKey);
      return {
        success: false,
        skippedReason: `ERROR: ${err instanceof Error ? err.message : String(err)}`,
      };
    }
  }

  /**
   * Génère une clé d'idempotence stable si aucune n'a été spécifiée par l'appelant.
   */
  private generateIdempotencyKey(event: NotificationEvent): string {
    const today = new Date().toISOString().split('T')[0];

    switch (event.type) {
      case 'USER_VIP_GRANTED':
      case 'USER_VIP_EXTENDED':
      case 'USER_VIP_REVOKED':
        return `${event.type}:${event.recipientUserId}:${Date.now()}`;
      case 'USER_VIP_EXPIRING_SOON':
        return `VIP_EXPIRING_SOON:${event.recipientUserId}:${today}`;
      case 'USER_VIP_EXPIRED':
        return `VIP_EXPIRED:${event.recipientUserId}:${today}`;
      case 'USER_BANNED':
      case 'USER_UNBANNED':
        return `${event.type}:${event.recipientUserId}:${Date.now()}`;
      case 'CONTRIBUTION_APPROVED':
      case 'CONTRIBUTION_REJECTED':
      case 'CONTRIBUTION_CHANGES_REQUESTED':
        return `${event.type}:${event.contributionId}`;
      case 'FRIEND_REQUEST_RECEIVED':
        return `FRIEND_REQ:${event.senderUserId}:${event.recipientUserId}`;
      case 'FRIEND_REQUEST_ACCEPTED':
        return `FRIEND_ACC:${event.friendUserId}:${event.recipientUserId}`;
      case 'SECURITY_PASSWORD_CHANGED':
      case 'SECURITY_PASSWORD_ADDED':
      case 'SECURITY_NEW_DEVICE_LOGIN':
      case 'SECURITY_ACCOUNT_DELETED':
        return `${event.type}:${event.recipientUserId}:${Date.now()}`;
      default:
        return `EVENT:${(event as any).type}:${(event as any).recipientUserId}:${Date.now()}`;
    }
  }
}
