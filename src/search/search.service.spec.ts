import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { SearchService } from './search.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';

describe('SearchService — Recherche globale transversale', () => {
  let service: SearchService;
  let prismaMock: any;
  let redisMock: any;

  beforeEach(async () => {
    prismaMock = {
      heritageEntry: { findMany: jest.fn().mockResolvedValue([]) },
      malagasyItem: { findMany: jest.fn().mockResolvedValue([]) },
      conte: { findMany: jest.fn().mockResolvedValue([]) },
      kabary: { findMany: jest.fn().mockResolvedValue([]) },
      poesie: { findMany: jest.fn().mockResolvedValue([]) },
      recitation: { findMany: jest.fn().mockResolvedValue([]) },
      citation: { findMany: jest.fn().mockResolvedValue([]) },
      rakiTenyWord: { findMany: jest.fn().mockResolvedValue([]) },
      learningLesson: { findMany: jest.fn().mockResolvedValue([]) },
    };

    redisMock = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue(true),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SearchService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: RedisService, useValue: redisMock },
      ],
    }).compile();

    service = module.get<SearchService>(SearchService);
  });

  it('retourne une liste vide si la requête fait moins de 2 caractères', async () => {
    const res = await service.searchAll({ q: 'a', lang: 'fr' });
    expect(res.total).toBe(0);
    expect(res.results).toEqual([]);
    expect(prismaMock.heritageEntry.findMany).not.toHaveBeenCalled();
  });

  it('agrège et met en cache les résultats patrimoniaux et contes', async () => {
    prismaMock.heritageEntry.findMany.mockResolvedValue([
      {
        id: 'he-1',
        slug: 'ranavalona-i',
        imageUrl: null,
        displayPeriod: '1828–1861',
        era: 'Royaume de Madagascar',
        epistemicStatus: 'HISTORICAL_FACT',
        category: { titleFr: 'Souverains', titleMg: 'Mpanjaka' },
        translations: [
          {
            locale: 'FR',
            title: 'Ranavalona Ire',
            subtitle: 'Reine de Madagascar',
            summary: 'Souveraineté intransigeante.',
          },
        ],
      },
    ]);

    const res = await service.searchAll({
      q: 'Ranavalona',
      lang: 'fr',
      types: 'heritage,conte',
    });

    expect(res.total).toBe(1);
    expect(res.results[0].type).toBe('heritage');
    expect(res.results[0].routeHint).toBe(
      '/(screens)/patrimoine/entry/ranavalona-i',
    );
    expect(prismaMock.malagasyItem.findMany).not.toHaveBeenCalled();
    expect(redisMock.set).toHaveBeenCalled();
  });

  it('étend la recherche kabary aux variantes Rasavolagna et retourne le libellé unifié', async () => {
    prismaMock.kabary.findMany.mockResolvedValue([
      {
        id: 'KABARY-003',
        slug: 'rasavolagna-fanolorana',
        title: 'Rasavôlagna fanolorana',
        titleFr: 'Rasavolagna de présentation',
        occasion: 'Rasavolagna fanolorana',
        occasionFr: 'Rasavolagna — Présentation & Accueil',
        illustration: null,
      },
    ]);

    const res = await service.searchAll({
      q: 'rasavolagna',
      lang: 'fr',
      types: 'kabary',
    });

    expect(res.total).toBe(1);
    expect(res.results[0].categoryLabel).toBe('Kabary & Rasavolagna');
    const calledWhere = prismaMock.kabary.findMany.mock.calls[0][0].where;
    const serialized = JSON.stringify(calledWhere.OR);
    expect(serialized).toContain('Rasavôlagna');
    expect(serialized).toContain('region');
  });
});
