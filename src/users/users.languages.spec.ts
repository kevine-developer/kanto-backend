import { jest } from '@jest/globals';
import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { LocksService } from '../locks/locks.service.js';
import { UpdateLanguagePreferencesDto } from './dto/update-language-preferences.dto.js';
import {
  createPrismaMock,
  type PrismaMock,
} from '../test-utils/mock-prisma.factory.js';

describe('Architecture Langues UI vs Contenus — Scénarios A à G (Backend)', () => {
  let controller: UsersController;
  let usersService: UsersService;
  let locksService: LocksService;
  let prismaMock: PrismaMock;
  let redisMock: {
    get: jest.Mock<any>;
    set: jest.Mock<any>;
    del: jest.Mock<any>;
  };

  // État simulé en mémoire imitant la persistance PostgreSQL
  let dbUiConfig: {
    id: string;
    enabledUiLocales: string[];
    defaultUiLocale: string;
  };
  let dbUser: {
    id: string;
    uiLocale: string | null;
    preferredContentLanguages: string[];
  };

  beforeEach(() => {
    dbUiConfig = {
      id: 'default',
      enabledUiLocales: ['fr', 'mg'],
      defaultUiLocale: 'fr',
    };
    dbUser = {
      id: 'user-kanto-1',
      uiLocale: 'fr',
      preferredContentLanguages: ['mg', 'fr'],
    };

    prismaMock = createPrismaMock();
    redisMock = {
      get: jest.fn<any>().mockResolvedValue(null),
      set: jest.fn<any>().mockResolvedValue('OK'),
      del: jest.fn<any>().mockResolvedValue(1),
    };

    prismaMock.appUiLanguageConfig.findUnique.mockImplementation(() =>
      Promise.resolve({ ...dbUiConfig }),
    );
    prismaMock.appUiLanguageConfig.upsert.mockImplementation(
      ({ update }: any) => {
        dbUiConfig = {
          ...dbUiConfig,
          enabledUiLocales:
            update?.enabledUiLocales ?? dbUiConfig.enabledUiLocales,
          defaultUiLocale:
            update?.defaultUiLocale ?? dbUiConfig.defaultUiLocale,
        };
        return Promise.resolve({ ...dbUiConfig });
      },
    );
    prismaMock.moduleLock.upsert.mockResolvedValue({});
    prismaMock.moduleLock.findUnique.mockResolvedValue(null);

    prismaMock.user.findUnique.mockImplementation(({ where }: any) => {
      if (where?.id === dbUser.id) {
        return Promise.resolve({ ...dbUser });
      }
      return Promise.resolve(null);
    });
    prismaMock.user.update.mockImplementation(({ data }: any) => {
      if (data.uiLocale !== undefined) {
        dbUser.uiLocale = data.uiLocale;
      }
      if (data.preferredContentLanguages !== undefined) {
        dbUser.preferredContentLanguages = [...data.preferredContentLanguages];
      }
      return Promise.resolve({ ...dbUser });
    });

    const locks = new LocksService(
      prismaMock as any,
      redisMock as any,
      { deleteMediaFromUrl: jest.fn() } as any,
    );
    locksService = locks;
    usersService = new UsersService(
      prismaMock as any,
      {} as any,
      {} as any,
      undefined,
      locksService,
    );
    controller = new UsersController(usersService);
  });

  it('Scénario A & B : UI en français peut consulter des contenus malgaches, UI en malgache peut consulter des contenus français', async () => {
    const session = { user: { id: dbUser.id } } as any;

    // Utilisateur met son UI en français et priorité contenu en malgache
    const prefsA = await controller.updateMyPreferences(
      { uiLocale: 'fr', preferredContentLanguages: ['mg'] },
      session,
    );
    expect(prefsA.effectiveUiLocale).toBe('fr');
    expect(prefsA.preferredContentLanguages).toEqual(['mg']);
    expect(prefsA.primaryContentLanguage).toBe('mg');

    // Utilisateur met son UI en malgache et priorité contenu en français
    const prefsB = await controller.updateMyPreferences(
      { uiLocale: 'mg', preferredContentLanguages: ['fr'] },
      session,
    );
    expect(prefsB.effectiveUiLocale).toBe('mg');
    expect(prefsB.preferredContentLanguages).toEqual(['fr']);
    expect(prefsB.primaryContentLanguage).toBe('fr');
  });

  it('Scénario C : désactiver le français côté admin bascule l’UI utilisateur vers malgache mais conserve ses contenus français intacts', async () => {
    const session = { user: { id: dbUser.id } } as any;
    await controller.updateMyPreferences(
      { uiLocale: 'fr', preferredContentLanguages: ['fr'] },
      session,
    );

    // L'admin désactive le français comme langue d'interface
    const updatedConfig = await locksService.updateAppLanguages({
      enabledUiLocales: ['mg'],
      defaultUiLocale: 'mg',
    });
    expect(updatedConfig.enabledUiLocales).toEqual(['mg']);
    expect(updatedConfig.defaultUiLocale).toBe('mg');

    // L'UI utilisateur bascule automatiquement vers mg (repli)...
    const resolved = await controller.getMyPreferences(session);
    expect(resolved.effectiveUiLocale).toBe('mg');
    expect(resolved.wasFallbackApplied).toBe(true);
    // ...mais sa préférence de contenu 'fr' est 100% préservée !
    expect(resolved.preferredContentLanguages).toEqual(['fr']);
    expect(resolved.primaryContentLanguage).toBe('fr');

    // Même avec UI restreinte à 'mg', l'utilisateur peut toujours choisir ['fr', 'mg'] pour ses contenus
    const updatedContentOnly = await controller.updateMyPreferences(
      { preferredContentLanguages: ['fr', 'mg'] },
      session,
    );
    expect(updatedContentOnly.preferredContentLanguages).toEqual(['fr', 'mg']);

    // En revanche, choisir une langue UI désactivée ('fr') est refusé
    await expect(
      controller.updateMyPreferences({ uiLocale: 'fr' }, session),
    ).rejects.toThrow(BadRequestException);
  });

  it('Scénario D : désactiver le malgache côté admin bascule l’UI vers français sans altérer les contenus malgaches', async () => {
    const session = { user: { id: dbUser.id } } as any;
    await controller.updateMyPreferences(
      { uiLocale: 'mg', preferredContentLanguages: ['mg', 'fr'] },
      session,
    );

    await locksService.updateAppLanguages({
      enabledUiLocales: ['fr'],
      defaultUiLocale: 'fr',
    });

    const resolved = await controller.getMyPreferences(session);
    expect(resolved.effectiveUiLocale).toBe('fr');
    expect(resolved.wasFallbackApplied).toBe(true);
    expect(resolved.preferredContentLanguages).toEqual(['mg', 'fr']);
  });

  it('Scénario E : interdiction stricte de désactiver la dernière langue UI active', async () => {
    await locksService.updateAppLanguages({
      enabledUiLocales: ['mg'],
      defaultUiLocale: 'mg',
    });

    await expect(
      locksService.updateAppLanguages({ enabledUiLocales: [] }),
    ).rejects.toThrow(BadRequestException);

    await expect(
      locksService.updateAppLanguages({ mg: false }),
    ).rejects.toThrow(BadRequestException);
  });

  it('Scénario F & G : changement dynamique UI n’altère jamais preferredContentLanguages et persiste à la reconnexion', async () => {
    const session = { user: { id: dbUser.id } } as any;
    await controller.updateMyPreferences(
      { uiLocale: 'fr', preferredContentLanguages: ['mg'] },
      session,
    );

    // Changement d'UI uniquement (fr -> mg -> fr)
    await controller.updateMyPreferences({ uiLocale: 'mg' }, session);
    expect(dbUser.preferredContentLanguages).toEqual(['mg']);

    await controller.updateMyPreferences({ uiLocale: 'fr' }, session);
    expect(dbUser.preferredContentLanguages).toEqual(['mg']);

    // Simulation reconnexion (nouveau GET /users/me/preferences)
    const afterReconnect = await controller.getMyPreferences(session);
    expect(afterReconnect.effectiveUiLocale).toBe('fr');
    expect(afterReconnect.preferredContentLanguages).toEqual(['mg']);
  });

  it('Validation DTO : rejette toute langue inconnue ou tableau vide sur UpdateLanguagePreferencesDto', async () => {
    const pipe = new ValidationPipe({
      whitelist: true,
      transform: true,
    });

    await expect(
      pipe.transform(
        { uiLocale: 'en' },
        { type: 'body', metatype: UpdateLanguagePreferencesDto },
      ),
    ).rejects.toThrow(BadRequestException);

    await expect(
      pipe.transform(
        { preferredContentLanguages: [] },
        { type: 'body', metatype: UpdateLanguagePreferencesDto },
      ),
    ).rejects.toThrow(BadRequestException);
  });
});
