import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { ItemsService } from './items.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import { ContentAccessControlService } from '../common/security/content-access-control.service.js';

describe('ItemsService — Dialectes & Filtrage régional', () => {
  let service: ItemsService;
  let prismaMock: any;
  let redisMock: any;
  let accessMock: any;

  beforeEach(async () => {
    prismaMock = {
      malagasyItem: {
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
        findFirst: jest.fn(),
        findUnique: jest.fn(),
      },
      dialectVariant: {
        findMany: jest.fn().mockResolvedValue([]),
      },
    };
    redisMock = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue('OK'),
      del: jest.fn().mockResolvedValue(1),
      delByPattern: jest.fn().mockResolvedValue(undefined),
    };
    accessMock = {
      filterMalagasyItems: jest.fn((data: unknown[]) => data),
      filterMalagasyItem: jest.fn((item: unknown) => item),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ItemsService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: RedisService, useValue: redisMock },
        { provide: ContentAccessControlService, useValue: accessMock },
      ],
    }).compile();

    service = module.get<ItemsService>(ItemsService);
  });

  it('filtre findAll par liste de dialectes insensible à la casse', async () => {
    prismaMock.malagasyItem.findMany.mockResolvedValue([{ id: 'i1', malagasy: 'Mbola tsara' }]);
    prismaMock.malagasyItem.count.mockResolvedValue(1);

    const res = await service.findAll({
      dialect: 'Betsimisaraka, Sakalava',
      page: 1,
      limit: 20,
    });

    expect(res.data).toHaveLength(1);
    expect(prismaMock.malagasyItem.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: 'PUBLISHED',
          dialectVariants: {
            some: {
              OR: [
                { dialectName: { equals: 'Betsimisaraka', mode: 'insensitive' } },
                { dialectName: { equals: 'Sakalava', mode: 'insensitive' } },
              ],
            },
          },
        }),
      }),
    );
  });

  it('filtre findAll par slug de région lorsque dialect n’est pas fourni', async () => {
    await service.findAll({
      regionSlug: 'Atsinanana',
      page: 1,
      limit: 10,
    });

    expect(prismaMock.malagasyItem.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          dialectVariants: {
            some: {
              region: {
                slug: 'atsinanana',
              },
            },
          },
        }),
      }),
    );
  });

  it('retourne les options de dialectes enrichies avec les décomptes et dialectes personnalisés', async () => {
    prismaMock.dialectVariant.findMany.mockResolvedValue([
      {
        dialectName: 'Betsimisaraka',
        region: {
          id: 'reg-1',
          name: 'Atsinanana',
          slug: 'atsinanana',
          provinceName: 'Toamasina',
        },
      },
      {
        dialectName: 'betsimisaraka',
        region: null,
      },
      {
        dialectName: 'Antambahoaka',
        region: {
          id: 'reg-2',
          name: 'Vatovavy',
          slug: 'vatovavy',
          provinceName: 'Fianarantsoa',
        },
      },
    ]);

    const options = await service.getDialectOptions();
    const betsi = options.find((d: any) => d.dialectName === 'Betsimisaraka');
    const extra = options.find((d: any) => d.dialectName === 'Antambahoaka');

    expect(betsi).toBeDefined();
    expect(betsi.variantsCount).toBe(2);
    expect(betsi.region?.slug).toBe('atsinanana');
    expect(extra).toBeDefined();
    expect(extra.variantsCount).toBe(1);
    expect(redisMock.set).toHaveBeenCalled();
  });

  it('filtre les notions du comparateur régional selon le parler choisi', async () => {
    prismaMock.malagasyItem.findMany.mockResolvedValue([]);
    prismaMock.dialectVariant.findMany.mockResolvedValue([]);

    const result = await service.getDialectComparatorData('Sakalava');

    expect(result.notions.length).toBeGreaterThan(0);
    expect(
      result.notions.every((n: any) =>
        n.variants.some((v: any) => v.dialectName === 'Sakalava'),
      ),
    ).toBe(true);
    expect(prismaMock.malagasyItem.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: 'PUBLISHED',
          dialectVariants: {
            some: {
              dialectName: { equals: 'Sakalava', mode: 'insensitive' },
            },
          },
        }),
      }),
    );
  });
});
