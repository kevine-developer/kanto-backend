import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { FombaService } from './fomba.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import { FombaCategory } from '../../generated/prisma/client.js';

describe('FombaService', () => {
  let service: FombaService;
  let prismaMock: any;
  let redisMock: any;

  beforeEach(async () => {
    prismaMock = {
      fombaProtocol: {
        count: jest.fn(),
        findMany: jest.fn(),
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      kabary: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
      learningTrack: {
        findFirst: jest.fn().mockResolvedValue(null),
      },
    };
    redisMock = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue('OK'),
      del: jest.fn().mockResolvedValue(1),
      delByPattern: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FombaService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: RedisService, useValue: redisMock },
      ],
    }).compile();

    service = module.get<FombaService>(FombaService);
  });

  it('liste les protocoles publiés filtrés par catégorie', async () => {
    prismaMock.fombaProtocol.findMany.mockResolvedValue([
      {
        id: 'f1',
        slug: 'famangiana-mana-manjo',
        category: FombaCategory.FAMANGIANA,
        titleFr: 'Le Famangiana',
        titleMg: 'Ny Famangiana',
      },
    ]);

    const res = await service.findAllPublic({
      category: FombaCategory.FAMANGIANA,
    });
    expect(res.total).toBe(1);
    expect(res.data[0].slug).toBe('famangiana-mana-manjo');
    expect(prismaMock.fombaProtocol.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          isPublished: true,
          category: FombaCategory.FAMANGIANA,
        }),
      }),
    );
  });

  it('lève NotFoundException si un protocole Fomba est introuvable', async () => {
    prismaMock.fombaProtocol.findFirst.mockResolvedValue(null);
    await expect(service.findOnePublic('inexistant')).rejects.toThrow(
      NotFoundException,
    );
  });
});
