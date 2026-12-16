import { jest } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import { LocksService } from './locks.service.js';

describe('LocksService — Gestion des langues d’application', () => {
  let service: LocksService;
  let prismaMock: any;
  let redisMock: any;
  let cloudinaryMock: any;

  beforeEach(() => {
    prismaMock = {
      moduleLock: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        upsert: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
      $executeRawUnsafe: jest.fn().mockResolvedValue(1),
      appUiLanguageConfig: {
        findUnique: jest.fn().mockResolvedValue(null),
        upsert: jest.fn().mockResolvedValue({}),
      },
      poesie: {
        deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
      },
    };

    redisMock = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue('OK'),
      del: jest.fn().mockResolvedValue(1),
    };

    cloudinaryMock = {
      deleteMediaFromUrl: jest.fn().mockResolvedValue(true),
    };

    service = new LocksService(prismaMock, redisMock, cloudinaryMock);
  });

  describe('getAppLanguages', () => {
    it('devrait retourner les deux langues actives par défaut si non verrouillées', async () => {
      prismaMock.moduleLock.findUnique
        .mockResolvedValueOnce({
          key: 'language:fr',
          isLocked: false,
          isVisible: true,
        })
        .mockResolvedValueOnce({
          key: 'language:mg',
          isLocked: false,
          isVisible: true,
        });

      const res = await service.getAppLanguages();

      expect(res.fr).toBe(true);
      expect(res.mg).toBe(true);
      expect(res.activeLanguages).toEqual(['fr', 'mg']);
      expect(res.defaultLanguage).toBe('fr');
    });

    it('devrait refléter correctement si la langue malagasy est désactivée', async () => {
      prismaMock.moduleLock.findUnique
        .mockResolvedValueOnce({
          key: 'language:fr',
          isLocked: false,
          isVisible: true,
        })
        .mockResolvedValueOnce({
          key: 'language:mg',
          isLocked: true,
          isVisible: false,
        });

      const res = await service.getAppLanguages();

      expect(res.fr).toBe(true);
      expect(res.mg).toBe(false);
      expect(res.activeLanguages).toEqual(['fr']);
      expect(res.defaultLanguage).toBe('fr');
    });

    it('devrait choisir mg comme langue par défaut si fr est désactivé', async () => {
      prismaMock.moduleLock.findUnique
        .mockResolvedValueOnce({
          key: 'language:fr',
          isLocked: true,
          isVisible: false,
        })
        .mockResolvedValueOnce({
          key: 'language:mg',
          isLocked: false,
          isVisible: true,
        });

      const res = await service.getAppLanguages();

      expect(res.fr).toBe(false);
      expect(res.mg).toBe(true);
      expect(res.activeLanguages).toEqual(['mg']);
      expect(res.defaultLanguage).toBe('mg');
    });
  });

  describe('updateAppLanguages — Règle de non-désactivation simultanée', () => {
    it('devrait refuser catégoriquement de désactiver les deux langues simultanément', async () => {
      prismaMock.moduleLock.findUnique
        .mockResolvedValueOnce({
          key: 'language:fr',
          isLocked: false,
          isVisible: true,
        })
        .mockResolvedValueOnce({
          key: 'language:mg',
          isLocked: false,
          isVisible: true,
        });

      await expect(
        service.updateAppLanguages({ fr: false, mg: false }),
      ).rejects.toThrow(BadRequestException);
    });

    it('devrait refuser de désactiver la seule langue restante active', async () => {
      // Actuellement : FR actif, MG inactif
      prismaMock.moduleLock.findUnique
        .mockResolvedValueOnce({
          key: 'language:fr',
          isLocked: false,
          isVisible: true,
        })
        .mockResolvedValueOnce({
          key: 'language:mg',
          isLocked: true,
          isVisible: false,
        });

      // Tentative de désactiver FR sans réactiver MG
      await expect(service.updateAppLanguages({ fr: false })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('devrait accepter de désactiver une langue si l’autre reste active', async () => {
      prismaMock.moduleLock.findUnique
        .mockResolvedValueOnce({
          key: 'language:fr',
          isLocked: false,
          isVisible: true,
        })
        .mockResolvedValueOnce({
          key: 'language:mg',
          isLocked: false,
          isVisible: true,
        });

      prismaMock.moduleLock.upsert.mockResolvedValue({});

      const res = await service.updateAppLanguages({ mg: false });

      expect(res.fr).toBe(true);
      expect(res.mg).toBe(false);
      expect(res.activeLanguages).toEqual(['fr']);
      expect(res.enabledUiLocales).toEqual(['fr']);
      expect(res.defaultUiLocale).toBe('fr');
      expect(prismaMock.moduleLock.upsert).toHaveBeenCalledTimes(2);
      expect(redisMock.del).toHaveBeenCalledWith('module_locks:public');
      expect(redisMock.del).toHaveBeenCalledWith('ui_languages:config');
    });

    it('permet de définir mg comme langue UI par défaut lorsque fr et mg sont actifs', async () => {
      prismaMock.appUiLanguageConfig.findUnique.mockResolvedValueOnce({
        id: 'default',
        enabledUiLocales: ['fr', 'mg'],
        defaultUiLocale: 'fr',
      });
      prismaMock.moduleLock.upsert.mockResolvedValue({});

      const res = await service.updateAppLanguages({
        enabledUiLocales: ['fr', 'mg'],
        defaultUiLocale: 'mg',
      });

      expect(res.enabledUiLocales).toEqual(['fr', 'mg']);
      expect(res.defaultUiLocale).toBe('mg');
      expect(res.defaultLanguage).toBe('mg');
      // Aucun cache de contenu n'est invalidé
      expect(redisMock.del).not.toHaveBeenCalledWith(
        expect.stringMatching(/conte|item|proverb|kabary|learning/i),
      );
    });
  });

  describe('deleteModuleLock', () => {
    it('devrait interdire la suppression des clés système de langue', async () => {
      await expect(service.deleteModuleLock('language:fr')).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.deleteModuleLock('language:mg')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('InfoBannerConfig — Gestion des bandeaux d’information', () => {
    beforeEach(() => {
      prismaMock.infoBannerConfig = {
        findUnique: jest.fn().mockResolvedValue(null),
        upsert: jest.fn().mockResolvedValue({}),
      };
    });

    it('retourne tous les emplacements activés par défaut si aucune ligne n’existe en base', async () => {
      const res = await service.getInfoBannerConfig();

      expect(res.globalEnabled).toBe(true);
      expect(res.totalCount).toBeGreaterThanOrEqual(12);
      expect(res.activeCount).toBe(res.totalCount);
      expect(res.placements['conte']).toBe(true);
      expect(res.placements['courses:catalog']).toBe(true);
      expect(res.placements['courses:track']).toBe(true);
      expect(res.placements['courses:lesson']).toBe(true);
    });

    it('désactive tous les bandeaux quand globalEnabled=false est envoyé seul', async () => {
      const res = await service.updateInfoBannerConfig({
        globalEnabled: false,
      });

      expect(res.globalEnabled).toBe(false);
      expect(res.activeCount).toBe(0);
      expect(Object.values(res.placements).every((v) => v === false)).toBe(
        true,
      );
      expect(prismaMock.infoBannerConfig.upsert).toHaveBeenCalledTimes(1);
      expect(redisMock.del).toHaveBeenCalledWith('info_banners:config');
    });

    it('réactive tous les bandeaux quand globalEnabled=true est envoyé seul', async () => {
      prismaMock.infoBannerConfig.findUnique.mockResolvedValue({
        id: 'default',
        globalEnabled: false,
        placements: { conte: false, 'courses:catalog': false },
      });

      const res = await service.updateInfoBannerConfig({
        globalEnabled: true,
      });

      expect(res.globalEnabled).toBe(true);
      expect(res.activeCount).toBe(res.totalCount);
      expect(res.placements['conte']).toBe(true);
      expect(res.placements['courses:catalog']).toBe(true);
    });

    it('permet d’activer ou désactiver un emplacement individuellement sans altérer les autres', async () => {
      const res = await service.updateInfoBannerConfig({
        placements: { proverbe: false },
      });

      expect(res.globalEnabled).toBe(true);
      expect(res.placements['proverbe']).toBe(false);
      expect(res.placements['conte']).toBe(true);
      expect(res.activeCount).toBe(res.totalCount - 1);
    });

    it('réactive globalEnabled lorsqu’un emplacement est réactivé depuis un état tout désactivé', async () => {
      const allOff: Record<string, boolean> = {};
      const defaults = await service.getInfoBannerConfig();
      for (const item of defaults.items) {
        allOff[item.key] = false;
      }

      prismaMock.infoBannerConfig.findUnique.mockResolvedValue({
        id: 'default',
        globalEnabled: false,
        placements: allOff,
      });

      const res = await service.updateInfoBannerConfig({
        placements: { 'courses:catalog': true },
      });

      expect(res.globalEnabled).toBe(true);
      expect(res.activeCount).toBe(1);
      expect(res.placements['courses:catalog']).toBe(true);
      expect(res.placements['conte']).toBe(false);
    });

    it('rejette une clé d’emplacement inconnue', async () => {
      await expect(
        service.updateInfoBannerConfig({
          placements: { unknown_screen: false },
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('cleanupUnauthenticSlam', () => {
    beforeEach(() => {
      prismaMock.infoBannerConfig = {
        findUnique: jest.fn().mockResolvedValue({
          id: 'default',
          globalEnabled: true,
          placements: { proverbe: true, slam: true },
        }),
        update: jest.fn().mockResolvedValue({}),
      };
      prismaMock.poesie.deleteMany.mockResolvedValue({ count: 2 });
    });

    it('masque category:slam, supprime les poésies slam et purge la clé banner slam', async () => {
      const res = await service.cleanupUnauthenticSlam();

      expect(res.moduleHidden).toBe(true);
      expect(res.deletedPoesies).toBe(2);
      expect(res.bannerCleaned).toBe(true);
      expect(prismaMock.moduleLock.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { key: 'category:slam' },
          update: expect.objectContaining({
            isLocked: true,
            isVisible: false,
          }),
        }),
      );
      expect(prismaMock.infoBannerConfig.update).toHaveBeenCalledWith({
        where: { id: 'default' },
        data: { placements: { proverbe: true } },
      });
      expect(redisMock.del).toHaveBeenCalledWith('module_locks:public');
      expect(redisMock.del).toHaveBeenCalledWith('info_banners:config');
    });
  });
});
