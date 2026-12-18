import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { HeritageV2Service } from './heritage-v2.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import {
  ContentLocale,
  EpistemicStatus,
  HeritageTranslationStatus,
} from '../../generated/prisma/client.js';
import {
  buildDynamicTimelineBuckets,
  selectPublishedTranslation,
} from './heritage-v2.constants.js';

describe('HeritageV2Service — Bilinguisme indépendant, Fiabilité & Chronologie', () => {
  let service: HeritageV2Service;
  let prismaMock: any;
  let redisMock: any;

  beforeEach(async () => {
    prismaMock = {
      heritageEntry: {
        findUnique: jest.fn(),
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
      },
      heritageEntryTranslation: {
        findUnique: jest.fn(),
        upsert: jest.fn(),
        update: jest.fn(),
      },
    };

    redisMock = {
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn().mockResolvedValue(true),
      delByPattern: jest.fn().mockResolvedValue(true),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HeritageV2Service,
        { provide: PrismaService, useValue: prismaMock },
        { provide: RedisService, useValue: redisMock },
      ],
    }).compile();

    service = module.get<HeritageV2Service>(HeritageV2Service);
  });

  it('refuse la publication FR d’un fait historique sans source vérifiable', async () => {
    prismaMock.heritageEntryTranslation.findUnique.mockResolvedValue({
      id: 'tr-1',
      entryId: 'entry-1',
      locale: ContentLocale.FR,
      title: 'Andrianampoinimerina',
      summary: 'Souverain unificateur de l’Imerina.',
      status: HeritageTranslationStatus.DRAFT,
    });
    prismaMock.heritageEntry.findUnique.mockResolvedValue({
      id: 'entry-1',
      epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
      _count: { sources: 0 },
    });

    await expect(
      service.setTranslationStatus(
        'entry-1',
        ContentLocale.FR,
        HeritageTranslationStatus.PUBLISHED,
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('autorise la publication d’une légende ou tradition orale sans source académique stricte', async () => {
    prismaMock.heritageEntryTranslation.findUnique.mockResolvedValue({
      id: 'tr-2',
      entryId: 'entry-2',
      locale: ContentLocale.MG,
      title: 'Rapeto sy Rasoalao',
      summary: 'Angano momba ny goavambe tao Itasy.',
      status: HeritageTranslationStatus.DRAFT,
    });
    prismaMock.heritageEntry.findUnique.mockResolvedValue({
      id: 'entry-2',
      epistemicStatus: EpistemicStatus.LEGEND,
      _count: { sources: 0 },
    });
    prismaMock.heritageEntryTranslation.update.mockResolvedValue({
      id: 'tr-2',
      locale: ContentLocale.MG,
      status: HeritageTranslationStatus.PUBLISHED,
    });

    const updated = await service.setTranslationStatus(
      'entry-2',
      ContentLocale.MG,
      HeritageTranslationStatus.PUBLISHED,
    );

    expect(updated.status).toBe(HeritageTranslationStatus.PUBLISHED);
    expect(redisMock.delByPattern).toHaveBeenCalled();
  });

  it('publie FR indépendamment de MG : strictLocale exclut MG si seul FR est publié', () => {
    const translations = [
      {
        locale: ContentLocale.FR,
        status: HeritageTranslationStatus.PUBLISHED,
        title: 'Colline d’Ambohimanga',
      },
      {
        locale: ContentLocale.MG,
        status: HeritageTranslationStatus.DRAFT,
        title: 'Ambohimanga',
      },
    ];

    const strictMg = selectPublishedTranslation(
      translations,
      ContentLocale.MG,
      true,
    );
    expect(strictMg.active).toBeNull();
    expect(strictMg.availableLocales).toEqual([ContentLocale.FR]);

    const fallbackMg = selectPublishedTranslation(
      translations,
      ContentLocale.MG,
      false,
    );
    expect(fallbackMg.active?.locale).toBe(ContentLocale.FR);
    expect(fallbackMg.isFallback).toBe(true);
  });

  it('classe un mandat chevauchant (1787–1810) dans 1750–1800 et 1800–1850 sans duplication', () => {
    const buckets = buildDynamicTimelineBuckets(
      [
        { startYear: 1787, endYear: 1810 },
        { startYear: null, endYear: null },
      ],
      50,
    );

    expect(buckets.map((b) => b.id)).toEqual([
      '1750-1800',
      '1800-1850',
      'UNKNOWN',
    ]);
    expect(buckets[0].count).toBe(1);
    expect(buckets[1].count).toBe(1);
    expect(buckets[2].count).toBe(1);
  });
});
