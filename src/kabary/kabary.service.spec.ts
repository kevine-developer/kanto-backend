import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { KabaryService } from './kabary.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import { seedKabaryCorpus } from './kabary-seed.util.js';
import { KABARY_RASAVOLAGNA_SEED } from './kabary.seed-data.js';

describe('KabaryService & Seed Kabary / Rasavolagna', () => {
  let service: KabaryService;
  let prismaMock: any;
  let redisMock: any;

  beforeEach(async () => {
    prismaMock = {
      kabary: {
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
      },
      kabaryStep: {
        create: jest.fn(),
      },
    };

    redisMock = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue(true),
      del: jest.fn().mockResolvedValue(1),
      delByPattern: jest.fn().mockResolvedValue(1),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        KabaryService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: RedisService, useValue: redisMock },
      ],
    }).compile();

    service = module.get<KabaryService>(KabaryService);
  });

  it('seedKabaryCorpus reste strictement idempotent et ajoute les Rasavolagna manquants sans écraser les Kabary existants', async () => {
    prismaMock.kabary.findFirst.mockImplementation(async ({ where }: any) => {
      const orList = where?.OR ?? [];
      const ids = orList.map((entry: any) => entry.id).filter(Boolean);
      if (ids.includes('KABARY-001') || ids.includes('KABARY-002')) {
        return { id: ids[0] };
      }
      return null;
    });
    prismaMock.kabary.findUnique.mockResolvedValue(null);
    prismaMock.kabary.create.mockImplementation(async ({ data }: any) => ({
      id: data.id,
      slug: data.slug,
    }));

    const stats = await seedKabaryCorpus(prismaMock, KABARY_RASAVOLAGNA_SEED);

    expect(stats.total).toBe(5);
    expect(stats.unchanged).toBe(2);
    expect(stats.created).toBe(3);
    expect(stats.errors).toBe(0);
    expect(prismaMock.kabary.create).toHaveBeenCalledTimes(3);
    expect(prismaMock.kabary.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          id: 'KABARY-003',
          occasion: 'Rasavolagna fanolorana',
        }),
      }),
    );
    expect(prismaMock.kabaryStep.create).toHaveBeenCalled();
  });

  it('findAll recherche ensemble dans les Kabary, Rasavolagna et les régions', async () => {
    await service.findAll({ search: 'rasavolagna' });

    expect(prismaMock.kabary.findMany).toHaveBeenCalledTimes(1);
    const callWhere = prismaMock.kabary.findMany.mock.calls[0][0].where;
    const serialized = JSON.stringify(callWhere.OR);
    expect(serialized).toContain('Rasavôlagna');
    expect(serialized).toContain('Rasavolagna');
    expect(serialized).toContain('region');
  });

  it('onModuleInit invalide le cache lorsque de nouveaux discours Rasavolagna sont ajoutés', async () => {
    prismaMock.kabary.findFirst.mockResolvedValue(null);
    prismaMock.kabary.findUnique.mockResolvedValue(null);
    prismaMock.kabary.create.mockImplementation(async ({ data }: any) => ({
      id: data.id,
    }));

    await service.onModuleInit();

    expect(redisMock.delByPattern).toHaveBeenCalled();
  });
});
