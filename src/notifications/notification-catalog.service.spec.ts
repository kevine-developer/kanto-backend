import { jest } from '@jest/globals';
import { NotFoundException } from '@nestjs/common';
import { NotificationCatalogService } from './notification-catalog.service.js';
import { DEFAULT_NOTIFICATION_CATALOG } from './constants/notification-catalog.constant.js';

describe('NotificationCatalogService', () => {
  let service: NotificationCatalogService;
  let mockPrisma: any;
  let mockRedis: any;
  let mockNotificationsService: any;

  beforeEach(() => {
    mockPrisma = {
      $executeRawUnsafe: jest.fn<any>().mockResolvedValue(undefined),
      $queryRawUnsafe: jest.fn<any>().mockResolvedValue([]),
      user: {
        findMany: jest.fn<any>().mockResolvedValue([]),
      },
    };
    mockRedis = {
      get: jest.fn<any>().mockResolvedValue(null),
      set: jest.fn<any>().mockResolvedValue(undefined),
      del: jest.fn<any>().mockResolvedValue(undefined),
      sMembers: jest.fn<any>().mockResolvedValue([]),
    };
    mockNotificationsService = {
      sendExpoPush: jest.fn<any>().mockResolvedValue(undefined),
    };

    service = new NotificationCatalogService(
      mockPrisma,
      mockRedis,
      mockNotificationsService,
    );
  });

  it('ne contient aucune notification de badge obsolète dans le catalogue par défaut', () => {
    const keys = DEFAULT_NOTIFICATION_CATALOG.map((item) => item.key);
    expect(keys.some((k) => k.includes('BADGE'))).toBe(false);
    expect(
      DEFAULT_NOTIFICATION_CATALOG.some((i) =>
        i.defaultTargetRoute.includes('tab=badges'),
      ),
    ).toBe(false);
  });

  it('retourne le catalogue complet avec les nouveaux créneaux (SRS, série, clôture événement, patrimoine)', async () => {
    const catalog = await service.getAdminCatalog();
    const keys = catalog.items.map((item) => item.key);

    expect(keys).toContain('STREAK_RISK_REMINDER');
    expect(keys).toContain('LEARNING_SRS_REVIEW');
    expect(keys).toContain('EVENT_COMPLETED_RESULTS');
    expect(keys).toContain('SMART_HERITAGE_DISCOVERY');
    expect(catalog.summary.total).toBe(DEFAULT_NOTIFICATION_CATALOG.length);
  });

  it('interpole proprement les variables dynamiques et respecte l’état désactivé', async () => {
    mockPrisma.$queryRawUnsafe.mockResolvedValueOnce([
      {
        key: 'STREAK_RISK_REMINDER',
        enabled: true,
        titleMg: null,
        titleFr: 'Plus que quelques heures : série {{streakDays}}j',
        messageMg: null,
        messageFr: null,
        badgeText: null,
        targetRoute: null,
        updatedAt: new Date(),
      },
    ]);

    const resolved = await service.resolveTemplate('STREAK_RISK_REMINDER', {
      streakDays: 9,
    });
    expect(resolved?.titleFr).toBe('Plus que quelques heures : série 9j');

    mockRedis.get.mockResolvedValueOnce({
      STREAK_RISK_REMINDER: {
        key: 'STREAK_RISK_REMINDER',
        enabled: false,
      },
    });
    const disabled = await service.resolveTemplate('STREAK_RISK_REMINDER', {
      streakDays: 9,
    });
    expect(disabled).toBeNull();
  });

  it('lève NotFoundException pour une clé inconnue lors de la mise à jour', async () => {
    await expect(
      service.updateTemplateConfig('INCONNU_XYZ', { enabled: false }),
    ).rejects.toThrow(NotFoundException);
  });
});
