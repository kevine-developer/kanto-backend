import {
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import {
  CACHE_KEYS,
  CACHE_TTL,
} from '../common/constants/cache.constant.js';
import { NotificationsService } from './notifications.service.js';
import {
  DEFAULT_NOTIFICATION_CATALOG,
  NotificationCatalogDefault,
  NotificationTriggerType,
  interpolateNotificationTemplate,
} from './constants/notification-catalog.constant.js';
import { UpdateNotificationTemplateDto } from './dto/notification-catalog.dto.js';

interface StoredTemplateConfigRow {
  key: string;
  enabled: boolean;
  titleMg: string | null;
  titleFr: string | null;
  messageMg: string | null;
  messageFr: string | null;
  badgeText: string | null;
  targetRoute: string | null;
  updatedAt: Date;
}

export interface NotificationCatalogItem extends NotificationCatalogDefault {
  enabled: boolean;
  titleMg: string;
  titleFr: string;
  messageMg: string;
  messageFr: string;
  badgeText: string;
  targetRoute: string;
  isCustomized: boolean;
  updatedAt: string | null;
}

export interface ResolvedNotificationCopy {
  key: string;
  category: string;
  titleMg: string;
  titleFr: string;
  messageMg: string;
  messageFr: string;
  badgeText: string;
  badgeType: string;
  iconName: string;
  iconColor: string;
  targetRoute: string;
}

const CACHE_KEY_CATALOG_OVERRIDES = CACHE_KEYS.NOTIFICATIONS_CATALOG_OVERRIDES;
const CACHE_TTL_SECONDS = CACHE_TTL.SHORT;

@Injectable()
export class NotificationCatalogService implements OnModuleInit {
  private readonly logger = new Logger(NotificationCatalogService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redisService: RedisService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.ensureTableExists();
  }

  private async ensureTableExists(): Promise<void> {
    try {
      await this.prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "notification_template_configs" (
          "key" TEXT NOT NULL,
          "enabled" BOOLEAN NOT NULL DEFAULT true,
          "titleMg" TEXT,
          "titleFr" TEXT,
          "messageMg" TEXT,
          "messageFr" TEXT,
          "badgeText" TEXT,
          "targetRoute" TEXT,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "notification_template_configs_pkey" PRIMARY KEY ("key")
        );
      `);
    } catch (err: unknown) {
      this.logger.debug(
        `Vérification table notification_template_configs : ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  private async loadOverridesMap(): Promise<
    Record<string, StoredTemplateConfigRow>
  > {
    try {
      const cached = await this.redisService.get<
        Record<string, StoredTemplateConfigRow>
      >(CACHE_KEY_CATALOG_OVERRIDES);
      if (cached && typeof cached === 'object') {
        return cached;
      }
    } catch {
      // Cache indisponible : lecture directe BDD
    }

    try {
      const rows = await this.prisma.$queryRawUnsafe<StoredTemplateConfigRow[]>(
        `SELECT "key", "enabled", "titleMg", "titleFr", "messageMg", "messageFr", "badgeText", "targetRoute", "updatedAt"
         FROM "notification_template_configs"`,
      );
      const map: Record<string, StoredTemplateConfigRow> = {};
      if (Array.isArray(rows)) {
        for (const row of rows) {
          if (row?.key) {
            map[row.key] = row;
          }
        }
      }
      void this.redisService
        .set(CACHE_KEY_CATALOG_OVERRIDES, map, CACHE_TTL_SECONDS)
        .catch(() => {});
      return map;
    } catch {
      return {};
    }
  }

  private mergeCatalogItem(
    def: NotificationCatalogDefault,
    override?: StoredTemplateConfigRow,
  ): NotificationCatalogItem {
    const titleMg = override?.titleMg?.trim() || def.defaultTitleMg;
    const titleFr = override?.titleFr?.trim() || def.defaultTitleFr;
    const messageMg = override?.messageMg?.trim() || def.defaultMessageMg;
    const messageFr = override?.messageFr?.trim() || def.defaultMessageFr;
    const badgeText = override?.badgeText?.trim() || def.defaultBadgeText;
    const targetRoute = override?.targetRoute?.trim() || def.defaultTargetRoute;
    const enabled =
      override && typeof override.enabled === 'boolean'
        ? override.enabled
        : def.defaultEnabled;

    const isCustomized = Boolean(
      override &&
      (override.enabled !== def.defaultEnabled ||
        (override.titleMg && override.titleMg.trim() !== def.defaultTitleMg) ||
        (override.titleFr && override.titleFr.trim() !== def.defaultTitleFr) ||
        (override.messageMg &&
          override.messageMg.trim() !== def.defaultMessageMg) ||
        (override.messageFr &&
          override.messageFr.trim() !== def.defaultMessageFr) ||
        (override.badgeText &&
          override.badgeText.trim() !== def.defaultBadgeText) ||
        (override.targetRoute &&
          override.targetRoute.trim() !== def.defaultTargetRoute)),
    );

    return {
      ...def,
      enabled,
      titleMg,
      titleFr,
      messageMg,
      messageFr,
      badgeText,
      targetRoute,
      isCustomized,
      updatedAt: override?.updatedAt
        ? new Date(override.updatedAt).toISOString()
        : null,
    };
  }

  async getAdminCatalog() {
    const overrides = await this.loadOverridesMap();
    const items = DEFAULT_NOTIFICATION_CATALOG.map((def) =>
      this.mergeCatalogItem(def, overrides[def.key]),
    );

    const byTriggerType: Record<NotificationTriggerType, number> = {
      EVENT: 0,
      CRON: 0,
      SMART_LOCAL: 0,
    };

    let enabledCount = 0;
    let customizedCount = 0;

    for (const item of items) {
      byTriggerType[item.triggerType] =
        (byTriggerType[item.triggerType] || 0) + 1;
      if (item.enabled) enabledCount++;
      if (item.isCustomized) customizedCount++;
    }

    return {
      items,
      summary: {
        total: items.length,
        enabledCount,
        disabledCount: items.length - enabledCount,
        customizedCount,
        byTriggerType,
      },
    };
  }

  /**
   * Renvoie les modèles des créneaux intelligents mobiles (SMART_LOCAL)
   * afin que l'application mobile puisse synchroniser ses textes et activations.
   */
  async getPublicSmartTemplates() {
    const overrides = await this.loadOverridesMap();
    const smartItems = DEFAULT_NOTIFICATION_CATALOG.filter(
      (def) => def.triggerType === 'SMART_LOCAL' && def.smartChannelKey,
    ).map((def) => {
      const merged = this.mergeCatalogItem(def, overrides[def.key]);
      return {
        key: merged.key,
        channelKey: merged.smartChannelKey!,
        enabled: merged.enabled,
        category: merged.category,
        titleMg: merged.titleMg,
        titleFr: merged.titleFr,
        messageMg: merged.messageMg,
        messageFr: merged.messageFr,
        badgeText: merged.badgeText,
        targetRoute: merged.targetRoute,
        defaultHour: merged.defaultHour,
        defaultMinute: merged.defaultMinute,
        defaultWeekday: merged.defaultWeekday,
      };
    });

    return { items: smartItems };
  }

  /**
   * Résout un modèle de notification avec les variables dynamiques.
   * Retourne null si le modèle a été désactivé par l'administration.
   */
  async resolveTemplate(
    key: string,
    variables?: Record<string, string | number | undefined | null>,
  ): Promise<ResolvedNotificationCopy | null> {
    const def = DEFAULT_NOTIFICATION_CATALOG.find((item) => item.key === key);
    if (!def) {
      return null;
    }

    const overrides = await this.loadOverridesMap();
    const merged = this.mergeCatalogItem(def, overrides[key]);

    if (!merged.enabled && key !== 'SECURITY_PASSWORD_CHANGED') {
      return null;
    }

    return {
      key: merged.key,
      category: merged.category,
      titleMg: interpolateNotificationTemplate(merged.titleMg, variables),
      titleFr: interpolateNotificationTemplate(merged.titleFr, variables),
      messageMg: interpolateNotificationTemplate(merged.messageMg, variables),
      messageFr: interpolateNotificationTemplate(merged.messageFr, variables),
      badgeText: interpolateNotificationTemplate(merged.badgeText, variables),
      badgeType: merged.defaultBadgeType,
      iconName: merged.defaultIconName,
      iconColor: merged.defaultIconColor,
      targetRoute: interpolateNotificationTemplate(
        merged.targetRoute,
        variables,
      ),
    };
  }

  async updateTemplateConfig(
    key: string,
    dto: UpdateNotificationTemplateDto,
  ): Promise<NotificationCatalogItem> {
    const def = DEFAULT_NOTIFICATION_CATALOG.find((item) => item.key === key);
    if (!def) {
      throw new NotFoundException(
        `Modèle de notification introuvable pour la clé "${key}".`,
      );
    }

    const overrides = await this.loadOverridesMap();
    const current = overrides[key];

    const nextEnabled =
      key === 'SECURITY_PASSWORD_CHANGED'
        ? true
        : typeof dto.enabled === 'boolean'
          ? dto.enabled
          : (current?.enabled ?? def.defaultEnabled);

    const normalizeOptional = (
      val: string | undefined,
      fallback: string | null | undefined,
    ) => {
      if (val === undefined) return fallback ?? null;
      const trimmed = val.trim();
      return trimmed.length > 0 ? trimmed : null;
    };

    const nextTitleMg = normalizeOptional(dto.titleMg, current?.titleMg);
    const nextTitleFr = normalizeOptional(dto.titleFr, current?.titleFr);
    const nextMessageMg = normalizeOptional(dto.messageMg, current?.messageMg);
    const nextMessageFr = normalizeOptional(dto.messageFr, current?.messageFr);
    const nextBadgeText = normalizeOptional(dto.badgeText, current?.badgeText);
    const nextTargetRoute = normalizeOptional(
      dto.targetRoute,
      current?.targetRoute,
    );

    await this.prisma.$executeRawUnsafe(
      `INSERT INTO "notification_template_configs"
         ("key", "enabled", "titleMg", "titleFr", "messageMg", "messageFr", "badgeText", "targetRoute", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
       ON CONFLICT ("key") DO UPDATE SET
         "enabled" = EXCLUDED."enabled",
         "titleMg" = EXCLUDED."titleMg",
         "titleFr" = EXCLUDED."titleFr",
         "messageMg" = EXCLUDED."messageMg",
         "messageFr" = EXCLUDED."messageFr",
         "badgeText" = EXCLUDED."badgeText",
         "targetRoute" = EXCLUDED."targetRoute",
         "updatedAt" = NOW()`,
      key,
      nextEnabled,
      nextTitleMg,
      nextTitleFr,
      nextMessageMg,
      nextMessageFr,
      nextBadgeText,
      nextTargetRoute,
    );

    await this.redisService.del(CACHE_KEY_CATALOG_OVERRIDES).catch(() => {});

    const refreshed = await this.loadOverridesMap();
    return this.mergeCatalogItem(def, refreshed[key]);
  }

  async resetTemplateConfig(key: string): Promise<NotificationCatalogItem> {
    const def = DEFAULT_NOTIFICATION_CATALOG.find((item) => item.key === key);
    if (!def) {
      throw new NotFoundException(
        `Modèle de notification introuvable pour la clé "${key}".`,
      );
    }

    await this.prisma.$executeRawUnsafe(
      `DELETE FROM "notification_template_configs" WHERE "key" = $1`,
      key,
    );

    await this.redisService.del(CACHE_KEY_CATALOG_OVERRIDES).catch(() => {});
    return this.mergeCatalogItem(def, undefined);
  }

  async testCatalogTemplate(key: string, targetToken?: string) {
    const def = DEFAULT_NOTIFICATION_CATALOG.find((item) => item.key === key);
    if (!def) {
      throw new NotFoundException(
        `Modèle de notification introuvable pour la clé "${key}".`,
      );
    }

    const overrides = await this.loadOverridesMap();
    const merged = this.mergeCatalogItem(def, overrides[key]);
    const sampleTitle = interpolateNotificationTemplate(
      merged.titleFr || merged.titleMg,
      def.sampleVariables,
    );
    const sampleBody = interpolateNotificationTemplate(
      merged.messageFr || merged.messageMg,
      def.sampleVariables,
    );
    const sampleRoute = interpolateNotificationTemplate(
      merged.targetRoute,
      def.sampleVariables,
    );

    let tokens: string[] = [];
    if (targetToken?.trim()) {
      tokens = [targetToken.trim()];
    } else {
      const users = await this.prisma.user.findMany({
        where: { pushToken: { not: null } },
        select: { pushToken: true },
        take: 15,
      });
      const userTokens = users
        .map((u) => u.pushToken)
        .filter((t): t is string => Boolean(t));
      const guestTokens = await this.redisService.sMembers(
        'expo_push_tokens:guests',
      );
      tokens = Array.from(
        new Set([...userTokens, ...(guestTokens || []).slice(0, 10)]),
      );
    }

    if (tokens.length === 0) {
      return {
        success: false,
        sentCount: 0,
        message:
          'Aucun appareil enregistré trouvé pour tester ce modèle. Ouvrez l’app Kanto sur un smartphone pour enregistrer un token.',
      };
    }

    await this.notificationsService.sendExpoPush(tokens, {
      title: sampleTitle,
      body: sampleBody,
      data: {
        isTest: true,
        templateKey: merged.key,
        category: merged.category,
        targetRoute: sampleRoute,
      },
    });

    return {
      success: true,
      sentCount: tokens.length,
      message: `Aperçu « ${merged.name} » envoyé vers ${tokens.length} appareil(s).`,
    };
  }
}
