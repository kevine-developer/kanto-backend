import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { HistoryService } from './history.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import { CloudinaryService } from '../integrations/cloudinary/cloudinary.service.js';
import { CloudinarySyncService } from '../integrations/cloudinary/cloudinary-sync.service.js';
import {
  DEFAULT_BANKNOTES,
  DEFAULT_HISTORY_DATES,
  DEFAULT_PRESIDENTS,
} from './constants/history-defaults.constant.js';

describe('HistoryService — Présidents & Synchronisation Prod', () => {
  let service: HistoryService;
  let prismaMock: any;
  let redisMock: any;

  beforeEach(async () => {
    prismaMock = {
      civicLesson: { count: jest.fn().mockResolvedValue(10) },
      president: {
        findMany: jest.fn().mockResolvedValue([]),
        upsert: jest.fn().mockResolvedValue({}),
      },
      banknote: { count: jest.fn().mockResolvedValue(10) },
      provinceBlason: { count: jest.fn().mockResolvedValue(6) },
      natureEmblem: { count: jest.fn().mockResolvedValue(6) },
      historyDate: {
        findMany: jest.fn().mockResolvedValue(
          DEFAULT_HISTORY_DATES.map((d) => ({
            id: d.id,
            imageUrl: d.imageUrl ?? null,
            orderIndex: d.orderIndex,
          })),
        ),
        upsert: jest.fn().mockResolvedValue({}),
      },
      nationalEmblem: { count: jest.fn().mockResolvedValue(6) },
    };

    redisMock = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue('OK'),
      delByPattern: jest.fn().mockResolvedValue(1),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HistoryService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: RedisService, useValue: redisMock },
        {
          provide: CloudinaryService,
          useValue: { isConfigured: jest.fn().mockReturnValue(false) },
        },
        {
          provide: CloudinarySyncService,
          useValue: { syncLocalUploadsToCloudinary: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<HistoryService>(HistoryService);
  });

  it('sépare Andry Nirina Rajoelina entre Transition (HAT) et 4ème République dans un ordre chronologique exact', () => {
    const rajoelinaHat = DEFAULT_PRESIDENTS.find(
      (p) => p.id === 'rajoelina-transition',
    );
    const rajaona = DEFAULT_PRESIDENTS.find(
      (p) => p.id === 'rajaonarimampianina',
    );
    const rakotovao = DEFAULT_PRESIDENTS.find((p) => p.id === 'rakotovao');
    const rajoelina4 = DEFAULT_PRESIDENTS.find((p) => p.id === 'rajoelina');
    const randrianirina = DEFAULT_PRESIDENTS.find(
      (p) => p.id === 'randrianirina',
    );

    expect(rajoelinaHat).toBeDefined();
    expect(rajoelinaHat?.republic).toBe('Transition (HAT)');
    expect(rajoelinaHat?.period).toBe('2009 - 2014');

    expect(rajaona).toBeDefined();
    expect(rakotovao).toBeDefined();

    expect(rajoelina4).toBeDefined();
    expect(rajoelina4?.republic).toBe('4ème République');
    expect(rajoelina4?.period).toBe('2019 - Oct. 2025');

    expect(randrianirina).toBeDefined();
    expect(randrianirina?.period).toBe('Oct. 2025 - Présent');

    expect(rajoelinaHat!.orderIndex).toBeLessThan(rajaona!.orderIndex);
    expect(rajaona!.orderIndex).toBeLessThan(rakotovao!.orderIndex);
    expect(rakotovao!.orderIndex).toBeLessThan(rajoelina4!.orderIndex);
    expect(rajoelina4!.orderIndex).toBeLessThan(randrianirina!.orderIndex);
  });

  it('migre automatiquement les anciens présidents en prod tout en préservant les images existantes', async () => {
    prismaMock.president.findMany.mockResolvedValue([
      {
        id: 'rajoelina',
        imageUrl: 'https://cdn.kanto.mg/rajoelina-custom.jpg',
        period: '2009 - 2014 & 2019 - Présent',
        republic: 'Transition & 4ème Rép.',
        orderIndex: 6,
      },
    ]);

    await service.seedDefaultsIfEmpty(false);

    expect(prismaMock.president.upsert).toHaveBeenCalledTimes(
      DEFAULT_PRESIDENTS.length,
    );
    const rajoelinaCall = prismaMock.president.upsert.mock.calls.find(
      (call: any[]) => call[0].where.id === 'rajoelina',
    );
    expect(rajoelinaCall?.[0].update.imageUrl).toBe(
      'https://cdn.kanto.mg/rajoelina-custom.jpg',
    );
    expect(rajoelinaCall?.[0].update.period).toBe('2019 - Oct. 2025');
    expect(redisMock.delByPattern).toHaveBeenCalled();
  });

  it('n’effectue aucun upsert redondant lorsque tous les présidents de référence sont déjà à jour', async () => {
    prismaMock.president.findMany.mockResolvedValue(
      DEFAULT_PRESIDENTS.map((p) => ({
        id: p.id,
        imageUrl: p.imageUrl ?? null,
        period: p.period,
        republic: p.republic,
        orderIndex: p.orderIndex,
      })),
    );

    await service.seedDefaultsIfEmpty(false);

    expect(prismaMock.president.upsert).not.toHaveBeenCalled();
  });

  it('filtre les présidents côté serveur sur une tranche de 20 ans avec mandats séparés pour Ratsiraka', async () => {
    prismaMock.president.findMany.mockResolvedValue(DEFAULT_PRESIDENTS);

    const period1980 = (await service.getPresidents(false, {
      periodStart: '1980',
      periodEnd: '2000',
    })) as any[];
    const period2000 = (await service.getPresidents(false, {
      periodStart: '2000',
      periodEnd: '2020',
    })) as any[];

    expect(period1980.some((p) => p.id === 'ratsiraka')).toBe(true);
    expect(period1980.some((p) => p.id === 'ratsiraka-3eme-rep')).toBe(true);
    expect(period2000.some((p) => p.id === 'ratsiraka')).toBe(false);
    expect(period2000.some((p) => p.id === 'ratsiraka-3eme-rep')).toBe(true);
    expect(period1980.some((p) => p.id === 'ravalomanana')).toBe(false);
    expect(period2000.some((p) => p.id === 'ravalomanana')).toBe(true);
  });

  it('filtre et pagine les billets côté serveur par tranches de 20 ans selon l’année d’émission réelle', async () => {
    prismaMock.banknote.findMany = jest.fn().mockResolvedValue(DEFAULT_BANKNOTES);

    const result = (await service.getBanknotes(false, {
      periodStart: '1940',
      periodEnd: '1960',
      paginated: 'true',
      page: '1',
      limit: '10',
    })) as any;

    expect(result.items.map((b: any) => b.id)).toEqual(
      expect.arrayContaining([
        'billet-colonial-1000f',
        'billet-colonial-1950-500f',
      ]),
    );
    expect(
      result.items.some((b: any) => b.id === 'billet-colonial-500f'),
    ).toBe(false);
    expect(result.periods.map((p: any) => p.id)).toEqual([
      '1900-1920',
      '1920-1940',
      '1940-1960',
      '1960-1980',
      '1980-2000',
      '2000-2020',
    ]);
  });

  it('retourne la config par défaut (20 ans partout) et permet de la mettre à jour côté admin', async () => {
    const defaults = await service.getTimelineConfig();
    expect(defaults).toEqual({
      presidentsStepYears: 20,
      banknotesStepYears: 20,
      datesStepYears: 20,
      emblemsStepYears: 20,
    });

    prismaMock.$executeRawUnsafe = jest.fn().mockResolvedValue(1);
    const updated = await service.updateTimelineConfig({
      presidentsStepYears: 20,
      banknotesStepYears: 25,
    });
    expect(updated.banknotesStepYears).toBe(25);
    expect(updated.presidentsStepYears).toBe(20);
    expect(redisMock.set).toHaveBeenCalled();
    expect(redisMock.delByPattern).toHaveBeenCalled();
  });
});
