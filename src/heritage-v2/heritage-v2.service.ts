import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import { CACHE_KEYS, CACHE_TTL } from '../common/constants/cache.constant.js';
import {
  ContentLocale,
  HeritageEntryTranslation,
  HeritagePole,
  HeritageTranslationStatus,
  Prisma,
} from '../../generated/prisma/client.js';
import {
  buildDynamicTimelineBuckets,
  EPISTEMIC_META,
  HERITAGE_POLES_META,
  normalizeContentLocale,
  selectPublishedTranslation,
} from './heritage-v2.constants.js';
import {
  CreateHeritageCategoryDto,
  CreateHeritageEntryDto,
  CreateHeritageRelationDto,
  CreateSourceDto,
  LinkEntrySourceInputDto,
  LinkHeritageLearningDto,
  QueryHeritageEntriesDto,
  UpdateHeritageCategoryDto,
  UpdateHeritageEntryDto,
  UpdateSourceDto,
  UpsertHeritageTranslationDto,
} from './dto/heritage-v2.dto.js';

@Injectable()
export class HeritageV2Service {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  private async invalidateCache(): Promise<void> {
    await Promise.all([
      this.redis.delByPattern(CACHE_KEYS.HERITAGE_V2_PATTERN),
      this.redis.delByPattern(CACHE_KEYS.SEARCH_GLOBAL_PATTERN),
    ]);
  }

  private mapPublicEntry(
    entry: any,
    requestedLocale: ContentLocale,
    strictLocale = false,
  ) {
    const selection = selectPublishedTranslation<HeritageEntryTranslation>(
      (entry.translations || []) as HeritageEntryTranslation[],
      requestedLocale,
      strictLocale,
    );

    if (!selection.active) {
      return null;
    }

    const epistemicInfo = EPISTEMIC_META[entry.epistemicStatus];

    return {
      id: entry.id,
      slug: entry.slug,
      entryType: entry.entryType,
      epistemicStatus: entry.epistemicStatus,
      epistemicMeta: {
        labelFr: epistemicInfo?.labelFr,
        labelMg: epistemicInfo?.labelMg,
        shortFr: epistemicInfo?.shortFr,
        shortMg: epistemicInfo?.shortMg,
      },
      era: entry.era,
      startYear: entry.startYear,
      endYear: entry.endYear,
      displayPeriod: entry.displayPeriod,
      regionId: entry.regionId,
      region: entry.region
        ? {
            id: entry.region.id,
            name: entry.region.name,
            code: entry.region.code,
            slug: entry.region.slug,
            capital: entry.region.capital,
            provinceCode: entry.region.provinceCode,
            provinceName: entry.region.provinceName,
            districts: entry.region.districts,
          }
        : null,
      latitude: entry.latitude,
      longitude: entry.longitude,
      imageUrl: entry.imageUrl,
      imageUrlVerso: entry.imageUrlVerso,
      imageCredit: entry.imageCredit,
      imageLicense: entry.imageLicense,
      audioUrl: entry.audioUrl,
      authorId: entry.authorId,
      linkedConteId: entry.linkedConteId,
      legacySourceTable: entry.legacySourceTable,
      legacySourceId: entry.legacySourceId,
      metadata: entry.metadata,
      isFeatured: entry.isFeatured,
      viewCount: entry.viewCount,
      likesCount: entry.likesCount,
      category: entry.category
        ? {
            id: entry.category.id,
            slug: entry.category.slug,
            pole: entry.category.pole,
            titleFr: entry.category.titleFr,
            titleMg: entry.category.titleMg,
            defaultLayout: entry.category.defaultLayout,
            accentColor: entry.category.accentColor,
            icon: entry.category.icon,
          }
        : null,
      locale: selection.active.locale,
      requestedLocale: selection.requestedLocale,
      isTranslationFallback: selection.isFallback,
      availableLocales: selection.availableLocales,
      title: selection.active.title,
      subtitle: selection.active.subtitle,
      summary: selection.active.summary,
      sections: selection.active.sections,
      keyFacts: selection.active.keyFacts,
      epistemicNote: selection.active.epistemicNote,
      publishedAt: selection.active.publishedAt,
      sourcesCount: entry._count?.sources ?? entry.sources?.length ?? 0,
    };
  }

  /**
   * Sommaire complet des 5 Pôles du Patrimoine & de leurs catégories actives.
   */
  async getPolesSummary(lang?: string) {
    const locale = normalizeContentLocale(lang);
    const cacheKey = `${CACHE_KEYS.HERITAGE_V2_POLES}${locale}`;
    const cached = await this.redis.get<any>(cacheKey);
    if (cached) return cached;

    const categories = await this.prisma.heritageCategory.findMany({
      where: { isActive: true },
      orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
      include: {
        entries: {
          where: {
            translations: {
              some: { status: HeritageTranslationStatus.PUBLISHED },
            },
          },
          select: { id: true },
        },
      },
    });

    const poles = Object.values(HERITAGE_POLES_META)
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map((poleDef) => {
        const poleCategories = categories
          .filter((c) => c.pole === poleDef.pole)
          .map((c) => ({
            id: c.id,
            slug: c.slug,
            pole: c.pole,
            parentId: c.parentId,
            titleFr: c.titleFr,
            titleMg: c.titleMg,
            title: locale === ContentLocale.MG ? c.titleMg : c.titleFr,
            subtitleFr: c.subtitleFr,
            subtitleMg: c.subtitleMg,
            subtitle:
              locale === ContentLocale.MG
                ? c.subtitleMg || c.subtitleFr
                : c.subtitleFr || c.subtitleMg,
            descriptionFr: c.descriptionFr,
            descriptionMg: c.descriptionMg,
            icon: c.icon || poleDef.icon,
            accentColor: c.accentColor || poleDef.accentColor,
            coverImageUrl: c.coverImageUrl,
            defaultLayout: c.defaultLayout,
            orderIndex: c.orderIndex,
            entriesCount: c.entries.length,
          }));

        const totalEntries = poleCategories.reduce(
          (sum, c) => sum + c.entriesCount,
          0,
        );

        return {
          ...poleDef,
          title:
            locale === ContentLocale.MG ? poleDef.titleMg : poleDef.titleFr,
          subtitle:
            locale === ContentLocale.MG
              ? poleDef.subtitleMg
              : poleDef.subtitleFr,
          description:
            locale === ContentLocale.MG
              ? poleDef.descriptionMg
              : poleDef.descriptionFr,
          categoriesCount: poleCategories.length,
          entriesCount: totalEntries,
          categories: poleCategories,
        };
      });

    const result = {
      locale,
      poles,
      totalCategories: categories.length,
      totalEntries: poles.reduce((s, p) => s + p.entriesCount, 0),
    };

    await this.redis.set(cacheKey, result, CACHE_TTL.MEDIUM);
    return result;
  }

  /**
   * Liste des catégories patrimoniales actives.
   */
  async getCategories(pole?: HeritagePole, lang?: string) {
    const locale = normalizeContentLocale(lang);
    const categories = await this.prisma.heritageCategory.findMany({
      where: {
        isActive: true,
        ...(pole ? { pole } : {}),
      },
      orderBy: [{ orderIndex: 'asc' }, { titleFr: 'asc' }],
      include: {
        _count: {
          select: { entries: true },
        },
      },
    });

    return categories.map((c) => ({
      ...c,
      title: locale === ContentLocale.MG ? c.titleMg : c.titleFr,
      subtitle:
        locale === ContentLocale.MG
          ? c.subtitleMg || c.subtitleFr
          : c.subtitleFr || c.subtitleMg,
      entriesCount: c._count.entries,
    }));
  }

  private buildEntriesWhere(
    query: QueryHeritageEntriesDto,
    locale: ContentLocale,
  ): Prisma.HeritageEntryWhereInput {
    const translationFilter: Prisma.HeritageEntryTranslationWhereInput =
      query.strictLocale
        ? { locale, status: HeritageTranslationStatus.PUBLISHED }
        : { status: HeritageTranslationStatus.PUBLISHED };

    if (query.q?.trim()) {
      const search = query.q.trim();
      translationFilter.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { subtitle: { contains: search, mode: 'insensitive' } },
        { summary: { contains: search, mode: 'insensitive' } },
      ];
    }

    const andConditions: Prisma.HeritageEntryWhereInput[] = [
      { translations: { some: translationFilter } },
    ];

    if (query.pole) {
      andConditions.push({ category: { pole: query.pole } });
    }
    if (query.categorySlug) {
      andConditions.push({ category: { slug: query.categorySlug } });
    }
    if (query.entryType) {
      andConditions.push({ entryType: query.entryType });
    }
    if (query.epistemicStatus) {
      andConditions.push({ epistemicStatus: query.epistemicStatus });
    }
    if (query.regionId) {
      andConditions.push({ regionId: query.regionId });
    }
    if (query.provinceCode) {
      andConditions.push({
        region: { provinceCode: query.provinceCode.toUpperCase() },
      });
    }
    if (query.era?.trim()) {
      andConditions.push({
        era: { contains: query.era.trim(), mode: 'insensitive' },
      });
    }
    if (query.featured === true) {
      andConditions.push({ isFeatured: true });
    }
    if (query.unknownDates === true) {
      andConditions.push({ startYear: null });
    } else if (query.startYear !== undefined && query.endYear !== undefined) {
      // Chevauchement chronologique strict [startYear, endYear) sans duplication en base
      andConditions.push({
        startYear: { lt: query.endYear },
        OR: [
          { endYear: { gte: query.startYear } },
          { endYear: null, startYear: { gte: query.startYear } },
        ],
      });
    } else if (query.startYear !== undefined) {
      andConditions.push({ startYear: { gte: query.startYear } });
    } else if (query.endYear !== undefined) {
      andConditions.push({ startYear: { lte: query.endYear } });
    }

    return { AND: andConditions };
  }

  /**
   * Liste filtrable et paginée des fiches patrimoniales publiées.
   */
  async getEntries(query: QueryHeritageEntriesDto) {
    const locale = normalizeContentLocale(query.lang);
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 40));
    const skip = (page - 1) * limit;

    const where = this.buildEntriesWhere(query, locale);

    const [rows, total] = await Promise.all([
      this.prisma.heritageEntry.findMany({
        where,
        skip,
        take: limit,
        orderBy: [
          { orderIndex: 'asc' },
          { startYear: 'asc' },
          { createdAt: 'asc' },
        ],
        include: {
          category: true,
          region: true,
          translations: {
            where: { status: HeritageTranslationStatus.PUBLISHED },
          },
          _count: {
            select: { sources: true },
          },
        },
      }),
      this.prisma.heritageEntry.count({ where }),
    ]);

    const items = rows
      .map((entry) => this.mapPublicEntry(entry, locale, query.strictLocale))
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      locale,
    };
  }

  /**
   * Génère dynamiquement les périodes chronologiques disponibles selon les filtres courants.
   */
  async getTimelineBuckets(query: QueryHeritageEntriesDto, stepYears = 50) {
    const locale = normalizeContentLocale(query.lang);
    // Retirer startYear/endYear pour calculer l'étendue complète du jeu filtré
    const baseQuery: QueryHeritageEntriesDto = {
      ...query,
      startYear: undefined,
      endYear: undefined,
      unknownDates: undefined,
    };
    const where = this.buildEntriesWhere(baseQuery, locale);

    const rows = await this.prisma.heritageEntry.findMany({
      where,
      select: { startYear: true, endYear: true },
    });

    return {
      stepYears,
      totalEntries: rows.length,
      periods: buildDynamicTimelineBuckets(rows, stepYears),
    };
  }

  /**
   * Fiche documentaire complète : traductions, sources vérifiables, relations,
   * conte / leçon Apprendre liés, mini-quiz disponibles et état utilisateur.
   */
  async getEntryBySlugOrId(slugOrId: string, lang?: string, userId?: string) {
    const locale = normalizeContentLocale(lang);
    const entry = await this.prisma.heritageEntry.findFirst({
      where: {
        OR: [{ slug: slugOrId }, { id: slugOrId }],
      },
      include: {
        category: true,
        region: true,
        author: {
          include: {
            citations: {
              where: { status: 'PUBLISHED' },
              take: 3,
              orderBy: { viewCount: 'desc' },
            },
          },
        },
        linkedConte: {
          select: {
            id: true,
            slug: true,
            title: true,
            titleFr: true,
            subtitle: true,
            subtitleFr: true,
            illustration: true,
            audioUrlMg: true,
            audioUrlFr: true,
            status: true,
          },
        },
        translations: {
          where: { status: HeritageTranslationStatus.PUBLISHED },
        },
        sources: {
          orderBy: { orderIndex: 'asc' },
          include: { source: true },
        },
        outgoingRelations: {
          orderBy: { orderIndex: 'asc' },
          include: {
            toEntry: {
              include: {
                category: true,
                translations: {
                  where: { status: HeritageTranslationStatus.PUBLISHED },
                },
              },
            },
          },
        },
        incomingRelations: {
          orderBy: { orderIndex: 'asc' },
          include: {
            fromEntry: {
              include: {
                category: true,
                translations: {
                  where: { status: HeritageTranslationStatus.PUBLISHED },
                },
              },
            },
          },
        },
        learningLinks: {
          orderBy: { orderIndex: 'asc' },
          include: {
            lesson: {
              include: {
                track: {
                  select: {
                    id: true,
                    slug: true,
                    title: true,
                    titleMg: true,
                    color: true,
                  },
                },
              },
            },
          },
        },
        civicQuestions: {
          where: { status: 'PUBLISHED' },
          select: { id: true },
        },
        trueFalseQuestions: {
          where: { status: 'PUBLISHED' },
          select: { id: true },
        },
        riddleQuestions: {
          where: { status: 'PUBLISHED' },
          select: { id: true },
        },
      },
    });

    if (!entry) {
      throw new NotFoundException('Fiche patrimoniale introuvable');
    }

    const base = this.mapPublicEntry(entry, locale, false);
    if (!base) {
      throw new NotFoundException(
        'Cette fiche ne dispose pas encore de version publiée',
      );
    }

    let isFavorited = false;
    let isLiked = false;
    if (userId) {
      const [fav, like] = await Promise.all([
        this.prisma.favorite.findFirst({
          where: {
            userId,
            OR: [
              { heritageEntryId: entry.id },
              { targetType: 'HERITAGE_ENTRY', targetId: entry.id },
            ],
          },
          select: { id: true },
        }),
        this.prisma.like.findUnique({
          where: {
            userId_heritageEntryId: {
              userId,
              heritageEntryId: entry.id,
            },
          },
          select: { id: true },
        }),
      ]);
      isFavorited = Boolean(fav);
      isLiked = Boolean(like);
    }

    // Aussi inclure les quiz rattachés via legacySourceId si aucun FK direct n'est présent
    let legacyQuizCount = 0;
    if (entry.legacySourceId) {
      const [cCount, tfCount] = await Promise.all([
        this.prisma.civicQuizQuestion.count({
          where: { contentSourceId: entry.legacySourceId, status: 'PUBLISHED' },
        }),
        this.prisma.trueFalseQuestion.count({
          where: { contentSourceId: entry.legacySourceId, status: 'PUBLISHED' },
        }),
      ]);
      legacyQuizCount = cCount + tfCount;
    }

    const relatedEntries = [
      ...entry.outgoingRelations
        .map((rel) => {
          const mapped = this.mapPublicEntry(rel.toEntry, locale, false);
          return mapped
            ? {
                relationType: rel.relationType,
                direction: 'OUTGOING' as const,
                label:
                  locale === ContentLocale.MG
                    ? rel.labelMg || rel.labelFr
                    : rel.labelFr || rel.labelMg,
                entry: mapped,
              }
            : null;
        })
        .filter((x): x is NonNullable<typeof x> => x !== null),
      ...entry.incomingRelations
        .map((rel) => {
          const mapped = this.mapPublicEntry(rel.fromEntry, locale, false);
          return mapped
            ? {
                relationType: rel.relationType,
                direction: 'INCOMING' as const,
                label:
                  locale === ContentLocale.MG
                    ? rel.labelMg || rel.labelFr
                    : rel.labelFr || rel.labelMg,
                entry: mapped,
              }
            : null;
        })
        .filter((x): x is NonNullable<typeof x> => x !== null),
    ];

    return {
      ...base,
      isFavorited,
      isLiked,
      translationsByLocale: Object.fromEntries(
        entry.translations.map((t) => [t.locale, t]),
      ),
      sources: entry.sources.map((s) => ({
        id: s.source.id,
        code: s.source.code,
        title: s.source.title,
        authorOrOrg: s.source.authorOrOrg,
        publicationYear: s.source.publicationYear,
        sourceType: s.source.sourceType,
        reliabilityTier: s.source.reliabilityTier,
        url: s.source.url,
        isbnOrRef: s.source.isbnOrRef,
        citationDetail: s.citationDetail,
      })),
      relatedEntries,
      learningLessons: entry.learningLinks
        .filter((l) => l.lesson.isPublished)
        .map((l) => ({
          id: l.lesson.id,
          slug: l.lesson.slug,
          title: l.lesson.title,
          titleMg: l.lesson.titleMg,
          durationMinutes: l.lesson.durationMinutes,
          note: locale === ContentLocale.MG ? l.noteMg || l.noteFr : l.noteFr,
          track: l.lesson.track,
        })),
      linkedConte:
        entry.linkedConte && entry.linkedConte.status === 'PUBLISHED'
          ? entry.linkedConte
          : null,
      author: entry.author
        ? {
            id: entry.author.id,
            name: entry.author.name,
            bio: entry.author.bio,
            birthYear: entry.author.birthYear,
            deathYear: entry.author.deathYear,
            avatarUrl: entry.author.avatarUrl,
            sampleCitations: entry.author.citations,
          }
        : null,
      quizSummary: {
        civicCount: entry.civicQuestions.length,
        trueFalseCount: entry.trueFalseQuestions.length,
        riddleCount: entry.riddleQuestions.length,
        totalCount:
          entry.civicQuestions.length +
          entry.trueFalseQuestions.length +
          entry.riddleQuestions.length +
          legacyQuizCount,
      },
    };
  }

  /**
   * Mini-quiz contextualisé directement rattaché à une fiche patrimoniale.
   */
  async getEntryQuizzes(slugOrId: string) {
    const entry = await this.prisma.heritageEntry.findFirst({
      where: { OR: [{ slug: slugOrId }, { id: slugOrId }] },
      select: { id: true, slug: true, legacySourceId: true },
    });
    if (!entry) {
      throw new NotFoundException('Fiche patrimoniale introuvable');
    }

    const legacyMatch = entry.legacySourceId
      ? [{ contentSourceId: entry.legacySourceId }]
      : [];

    const [civic, trueFalse, riddles] = await Promise.all([
      this.prisma.civicQuizQuestion.findMany({
        where: {
          status: 'PUBLISHED',
          OR: [{ heritageEntryId: entry.id }, ...legacyMatch],
        },
        take: 10,
      }),
      this.prisma.trueFalseQuestion.findMany({
        where: {
          status: 'PUBLISHED',
          OR: [{ heritageEntryId: entry.id }, ...legacyMatch],
        },
        take: 10,
      }),
      this.prisma.riddleQuestion.findMany({
        where: {
          status: 'PUBLISHED',
          OR: [{ heritageEntryId: entry.id }, ...legacyMatch],
        },
        take: 5,
      }),
    ]);

    return {
      entryId: entry.id,
      slug: entry.slug,
      civic,
      trueFalse,
      riddles,
      total: civic.length + trueFalse.length + riddles.length,
    };
  }

  /**
   * Découverte patrimoniale du jour déterministe selon la date UTC.
   */
  async getDailyDiscovery(lang?: string) {
    const locale = normalizeContentLocale(lang);
    const todayKey = new Date().toISOString().slice(0, 10);
    const cacheKey = `${CACHE_KEYS.HERITAGE_V2_DAILY_PREFIX}${todayKey}:${locale}`;
    const cached = await this.redis.get<any>(cacheKey);
    if (cached) return cached;

    const candidates = await this.prisma.heritageEntry.findMany({
      where: {
        translations: {
          some: { status: HeritageTranslationStatus.PUBLISHED },
        },
      },
      orderBy: [{ isFeatured: 'desc' }, { orderIndex: 'asc' }, { id: 'asc' }],
      take: 80,
      include: {
        category: true,
        region: true,
        translations: {
          where: { status: HeritageTranslationStatus.PUBLISHED },
        },
        _count: { select: { sources: true } },
      },
    });

    if (candidates.length === 0) {
      return { date: todayKey, entry: null };
    }

    const dayIndex =
      todayKey.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) %
      candidates.length;
    const chosen = candidates[dayIndex];
    const entry = this.mapPublicEntry(chosen, locale, false);
    const payload = { date: todayKey, entry };

    await this.redis.set(cacheKey, payload, CACHE_TTL.SHORT);
    return payload;
  }

  /**
   * Retourne les 23 régions officielles structurées par province + points géolocalisés pour l'Atlas.
   */
  async getRegionsAndAtlas(provinceCode?: string, lang?: string) {
    const locale = normalizeContentLocale(lang);
    const cacheKey = `${CACHE_KEYS.HERITAGE_V2_REGIONS}${provinceCode || 'ALL'}:${locale}`;
    const cached = await this.redis.get<any>(cacheKey);
    if (cached) return cached;

    const regions = await this.prisma.region.findMany({
      where: {
        code: { not: null },
        ...(provinceCode ? { provinceCode: provinceCode.toUpperCase() } : {}),
      },
      orderBy: [{ orderIndex: 'asc' }, { name: 'asc' }],
      include: {
        _count: { select: { heritageEntries: true } },
      },
    });

    const geoEntries = await this.prisma.heritageEntry.findMany({
      where: {
        latitude: { not: null },
        longitude: { not: null },
        translations: {
          some: { status: HeritageTranslationStatus.PUBLISHED },
        },
      },
      include: {
        category: true,
        region: true,
        translations: {
          where: { status: HeritageTranslationStatus.PUBLISHED },
        },
        _count: { select: { sources: true } },
      },
    });

    const payload = {
      regions: regions.map((r) => ({
        id: r.id,
        name: r.name,
        code: r.code,
        slug: r.slug,
        capital: r.capital,
        provinceCode: r.provinceCode,
        provinceName: r.provinceName,
        districts: r.districts,
        areaKm2: r.areaKm2,
        svgRegionId: r.svgRegionId,
        latitude: r.latitude,
        longitude: r.longitude,
        description: r.description,
        entriesCount: r._count.heritageEntries,
      })),
      points: geoEntries
        .map((e) => this.mapPublicEntry(e, locale, false))
        .filter((x): x is NonNullable<typeof x> => x !== null),
    };

    await this.redis.set(cacheKey, payload, CACHE_TTL.MEDIUM);
    return payload;
  }

  async trackView(slugOrId: string, userId?: string) {
    const entry = await this.prisma.heritageEntry.findFirst({
      where: { OR: [{ slug: slugOrId }, { id: slugOrId }] },
      select: { id: true },
    });
    if (!entry) throw new NotFoundException('Fiche patrimoniale introuvable');

    await this.prisma.heritageEntry.update({
      where: { id: entry.id },
      data: { viewCount: { increment: 1 } },
    });

    if (userId) {
      await this.prisma.viewHistory.create({
        data: {
          userId,
          heritageEntryId: entry.id,
          targetType: 'HERITAGE_ENTRY',
          targetId: entry.id,
        },
      });
    }

    return { success: true };
  }

  async toggleLike(slugOrId: string, userId: string) {
    const entry = await this.prisma.heritageEntry.findFirst({
      where: { OR: [{ slug: slugOrId }, { id: slugOrId }] },
      select: { id: true },
    });
    if (!entry) throw new NotFoundException('Fiche patrimoniale introuvable');

    const existing = await this.prisma.like.findUnique({
      where: {
        userId_heritageEntryId: { userId, heritageEntryId: entry.id },
      },
    });

    if (existing) {
      await this.prisma.$transaction([
        this.prisma.like.delete({ where: { id: existing.id } }),
        this.prisma.heritageEntry.update({
          where: { id: entry.id },
          data: { likesCount: { decrement: 1 } },
        }),
      ]);
      return { liked: false };
    }

    await this.prisma.$transaction([
      this.prisma.like.create({
        data: { userId, heritageEntryId: entry.id },
      }),
      this.prisma.heritageEntry.update({
        where: { id: entry.id },
        data: { likesCount: { increment: 1 } },
      }),
    ]);

    return { liked: true };
  }

  async getPublicSources(search?: string) {
    return this.prisma.source.findMany({
      where: search?.trim()
        ? {
            OR: [
              { title: { contains: search.trim(), mode: 'insensitive' } },
              { authorOrOrg: { contains: search.trim(), mode: 'insensitive' } },
              { code: { contains: search.trim(), mode: 'insensitive' } },
            ],
          }
        : undefined,
      orderBy: [{ code: 'asc' }, { title: 'asc' }],
      include: {
        _count: { select: { entries: true } },
      },
    });
  }

  // =========================================================================
  // ADMINISTRATION — ÉDITION BILINGUE INDÉPENDANTE & FIABILITÉ HISTORIQUE
  // =========================================================================

  async getAdminOverview() {
    const [categories, entriesCount, publishedFr, publishedMg, sourcesCount] =
      await Promise.all([
        this.prisma.heritageCategory.findMany({
          orderBy: [{ pole: 'asc' }, { orderIndex: 'asc' }],
          include: { _count: { select: { entries: true } } },
        }),
        this.prisma.heritageEntry.count(),
        this.prisma.heritageEntryTranslation.count({
          where: {
            locale: ContentLocale.FR,
            status: HeritageTranslationStatus.PUBLISHED,
          },
        }),
        this.prisma.heritageEntryTranslation.count({
          where: {
            locale: ContentLocale.MG,
            status: HeritageTranslationStatus.PUBLISHED,
          },
        }),
        this.prisma.source.count(),
      ]);

    return {
      categories,
      stats: {
        categoriesCount: categories.length,
        entriesCount,
        publishedFr,
        publishedMg,
        sourcesCount,
      },
    };
  }

  async getAdminEntries(query: {
    pole?: HeritagePole;
    categoryId?: string;
    epistemicStatus?: string;
    q?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 25));
    const skip = (page - 1) * limit;

    const where: Prisma.HeritageEntryWhereInput = {
      ...(query.pole ? { category: { pole: query.pole } } : {}),
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.epistemicStatus
        ? { epistemicStatus: query.epistemicStatus as any }
        : {}),
      ...(query.q?.trim()
        ? {
            OR: [
              { slug: { contains: query.q.trim(), mode: 'insensitive' } },
              {
                translations: {
                  some: {
                    title: { contains: query.q.trim(), mode: 'insensitive' },
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.heritageEntry.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ updatedAt: 'desc' }, { orderIndex: 'asc' }],
        include: {
          category: true,
          region: true,
          translations: true,
          sources: { include: { source: true } },
          _count: {
            select: {
              civicQuestions: true,
              trueFalseQuestions: true,
              riddleQuestions: true,
              learningLinks: true,
            },
          },
        },
      }),
      this.prisma.heritageEntry.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  async getAdminEntryById(id: string) {
    const entry = await this.prisma.heritageEntry.findUnique({
      where: { id },
      include: {
        category: true,
        region: true,
        author: true,
        linkedConte: {
          select: { id: true, slug: true, title: true, titleFr: true },
        },
        translations: true,
        sources: {
          orderBy: { orderIndex: 'asc' },
          include: { source: true },
        },
        outgoingRelations: {
          orderBy: { orderIndex: 'asc' },
          include: {
            toEntry: { include: { translations: true, category: true } },
          },
        },
        learningLinks: {
          orderBy: { orderIndex: 'asc' },
          include: { lesson: { include: { track: true } } },
        },
      },
    });
    if (!entry) throw new NotFoundException('Fiche patrimoniale introuvable');
    return entry;
  }

  async createCategory(dto: CreateHeritageCategoryDto) {
    const existing = await this.prisma.heritageCategory.findUnique({
      where: { slug: dto.slug },
    });
    if (existing) {
      throw new ConflictException(
        `Le slug de catégorie « ${dto.slug} » existe déjà.`,
      );
    }
    const created = await this.prisma.heritageCategory.create({
      data: dto,
    });
    await this.invalidateCache();
    return created;
  }

  async updateCategory(id: string, dto: UpdateHeritageCategoryDto) {
    const existing = await this.prisma.heritageCategory.findUnique({
      where: { id },
    });
    if (!existing) throw new NotFoundException('Catégorie introuvable');

    const updated = await this.prisma.heritageCategory.update({
      where: { id },
      data: dto,
    });
    await this.invalidateCache();
    return updated;
  }

  async deleteCategory(id: string) {
    const count = await this.prisma.heritageEntry.count({
      where: { categoryId: id },
    });
    if (count > 0) {
      throw new BadRequestException(
        `Impossible de supprimer cette catégorie car elle contient encore ${count} fiche(s).`,
      );
    }
    await this.prisma.heritageCategory.delete({ where: { id } });
    await this.invalidateCache();
    return { success: true };
  }

  /**
   * Vérifie les prérequis avant la publication d'une traduction (FR ou MG).
   */
  private async assertCanPublishTranslation(
    entryId: string,
    locale: ContentLocale,
    title: string,
    summary: string,
  ): Promise<void> {
    if (!title?.trim() || !summary?.trim()) {
      throw new BadRequestException(
        `Impossible de publier la version ${locale} sans titre et résumé renseignés.`,
      );
    }

    const entry = await this.prisma.heritageEntry.findUnique({
      where: { id: entryId },
      include: { _count: { select: { sources: true } } },
    });
    if (!entry) throw new NotFoundException('Fiche patrimoniale introuvable');

    const epistemicRule = EPISTEMIC_META[entry.epistemicStatus];
    if (epistemicRule?.requiresSourceToPublish && entry._count.sources === 0) {
      throw new BadRequestException(
        'Un fait historique documenté doit être rattaché à au moins une source bibliographique vérifiable avant toute publication.',
      );
    }
  }

  async createEntry(dto: CreateHeritageEntryDto, adminUserId?: string) {
    const slugExists = await this.prisma.heritageEntry.findUnique({
      where: { slug: dto.slug },
    });
    if (slugExists) {
      throw new ConflictException(
        `Une fiche avec le slug « ${dto.slug} » existe déjà.`,
      );
    }

    if (
      dto.epistemicStatus === 'HISTORICAL_FACT' &&
      (!dto.sources || dto.sources.length === 0) &&
      (dto.translationFr?.status === HeritageTranslationStatus.PUBLISHED ||
        dto.translationMg?.status === HeritageTranslationStatus.PUBLISHED)
    ) {
      throw new BadRequestException(
        'Impossible de publier directement un fait historique sans source rattachée.',
      );
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const entry = await tx.heritageEntry.create({
        data: {
          slug: dto.slug,
          categoryId: dto.categoryId,
          entryType: dto.entryType,
          epistemicStatus: dto.epistemicStatus || 'HISTORICAL_FACT',
          era: dto.era,
          startYear: dto.startYear,
          endYear: dto.endYear,
          displayPeriod: dto.displayPeriod,
          regionId: dto.regionId,
          latitude: dto.latitude,
          longitude: dto.longitude,
          imageUrl: dto.imageUrl,
          imageUrlVerso: dto.imageUrlVerso,
          imageCredit: dto.imageCredit,
          imageLicense: dto.imageLicense,
          audioUrl: dto.audioUrl,
          authorId: dto.authorId,
          linkedConteId: dto.linkedConteId,
          metadata: (dto.metadata || {}) as Prisma.InputJsonValue,
          isFeatured: dto.isFeatured ?? false,
          orderIndex: dto.orderIndex ?? 0,
        },
      });

      if (dto.sources?.length) {
        await tx.heritageEntrySource.createMany({
          data: dto.sources.map((s, idx) => ({
            entryId: entry.id,
            sourceId: s.sourceId,
            citationDetail: s.citationDetail,
            orderIndex: s.orderIndex ?? idx,
          })),
        });
      }

      const translationsToCreate: {
        locale: ContentLocale;
        data: UpsertHeritageTranslationDto;
      }[] = [];
      if (dto.translationFr) {
        translationsToCreate.push({
          locale: ContentLocale.FR,
          data: dto.translationFr,
        });
      }
      if (dto.translationMg) {
        translationsToCreate.push({
          locale: ContentLocale.MG,
          data: dto.translationMg,
        });
      }

      for (const item of translationsToCreate) {
        await tx.heritageEntryTranslation.create({
          data: {
            entryId: entry.id,
            locale: item.locale,
            status: item.data.status || HeritageTranslationStatus.DRAFT,
            title: item.data.title,
            subtitle: item.data.subtitle,
            summary: item.data.summary,
            sections: (item.data.sections || []) as Prisma.InputJsonValue,
            keyFacts: item.data.keyFacts || [],
            epistemicNote: item.data.epistemicNote,
            publishedAt:
              item.data.status === HeritageTranslationStatus.PUBLISHED
                ? new Date()
                : null,
            reviewedById: adminUserId,
          },
        });
      }

      return entry;
    });

    await this.invalidateCache();
    return this.getAdminEntryById(created.id);
  }

  async updateEntry(id: string, dto: UpdateHeritageEntryDto) {
    const existing = await this.prisma.heritageEntry.findUnique({
      where: { id },
    });
    if (!existing)
      throw new NotFoundException('Fiche patrimoniale introuvable');

    await this.prisma.heritageEntry.update({
      where: { id },
      data: {
        ...dto,
        metadata:
          dto.metadata !== undefined
            ? (dto.metadata as Prisma.InputJsonValue)
            : undefined,
      },
    });

    await this.invalidateCache();
    return this.getAdminEntryById(id);
  }

  async deleteEntry(id: string) {
    const existing = await this.prisma.heritageEntry.findUnique({
      where: { id },
    });
    if (!existing)
      throw new NotFoundException('Fiche patrimoniale introuvable');

    await this.prisma.heritageEntry.delete({ where: { id } });
    await this.invalidateCache();
    return { success: true };
  }

  /**
   * Crée ou met à jour indépendamment la traduction FR ou MG sans toucher à l'autre langue.
   */
  async upsertTranslation(
    entryId: string,
    localeParam: ContentLocale,
    dto: UpsertHeritageTranslationDto,
    adminUserId?: string,
  ) {
    if (dto.status === HeritageTranslationStatus.PUBLISHED) {
      await this.assertCanPublishTranslation(
        entryId,
        localeParam,
        dto.title,
        dto.summary,
      );
    }

    const updated = await this.prisma.heritageEntryTranslation.upsert({
      where: { entryId_locale: { entryId, locale: localeParam } },
      create: {
        entryId,
        locale: localeParam,
        status: dto.status || HeritageTranslationStatus.DRAFT,
        title: dto.title,
        subtitle: dto.subtitle,
        summary: dto.summary,
        sections: (dto.sections || []) as Prisma.InputJsonValue,
        keyFacts: dto.keyFacts || [],
        epistemicNote: dto.epistemicNote,
        publishedAt:
          dto.status === HeritageTranslationStatus.PUBLISHED
            ? new Date()
            : null,
        reviewedById: adminUserId,
      },
      update: {
        title: dto.title,
        subtitle: dto.subtitle,
        summary: dto.summary,
        sections: (dto.sections || []) as Prisma.InputJsonValue,
        keyFacts: dto.keyFacts || [],
        epistemicNote: dto.epistemicNote,
        status: dto.status,
        publishedAt:
          dto.status === HeritageTranslationStatus.PUBLISHED
            ? new Date()
            : dto.status
              ? null
              : undefined,
        reviewedById: adminUserId,
      },
    });

    await this.invalidateCache();
    return updated;
  }

  /**
   * Change uniquement le statut de publication d'une langue donnée (ex: publier MG seul).
   */
  async setTranslationStatus(
    entryId: string,
    locale: ContentLocale,
    status: HeritageTranslationStatus,
    adminUserId?: string,
  ) {
    const translation = await this.prisma.heritageEntryTranslation.findUnique({
      where: { entryId_locale: { entryId, locale } },
    });
    if (!translation) {
      throw new NotFoundException(
        `Aucune rédaction en langue ${locale} trouvée pour cette fiche.`,
      );
    }

    if (status === HeritageTranslationStatus.PUBLISHED) {
      await this.assertCanPublishTranslation(
        entryId,
        locale,
        translation.title,
        translation.summary,
      );
    }

    const updated = await this.prisma.heritageEntryTranslation.update({
      where: { entryId_locale: { entryId, locale } },
      data: {
        status,
        publishedAt:
          status === HeritageTranslationStatus.PUBLISHED ? new Date() : null,
        reviewedById: adminUserId,
      },
    });

    await this.invalidateCache();
    return updated;
  }

  async createSource(dto: CreateSourceDto) {
    const created = await this.prisma.source.create({
      data: {
        ...dto,
        verifiedAt: new Date(),
      },
    });
    await this.invalidateCache();
    return created;
  }

  async updateSource(id: string, dto: UpdateSourceDto) {
    const existing = await this.prisma.source.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Source introuvable');
    const updated = await this.prisma.source.update({
      where: { id },
      data: dto,
    });
    await this.invalidateCache();
    return updated;
  }

  async deleteSource(id: string) {
    await this.prisma.source.delete({ where: { id } });
    await this.invalidateCache();
    return { success: true };
  }

  async linkEntrySource(entryId: string, dto: LinkEntrySourceInputDto) {
    const link = await this.prisma.heritageEntrySource.upsert({
      where: { entryId_sourceId: { entryId, sourceId: dto.sourceId } },
      create: {
        entryId,
        sourceId: dto.sourceId,
        citationDetail: dto.citationDetail,
        orderIndex: dto.orderIndex ?? 0,
      },
      update: {
        citationDetail: dto.citationDetail,
        orderIndex: dto.orderIndex ?? 0,
      },
      include: { source: true },
    });
    await this.invalidateCache();
    return link;
  }

  async unlinkEntrySource(entryId: string, sourceId: string) {
    await this.prisma.heritageEntrySource.delete({
      where: { entryId_sourceId: { entryId, sourceId } },
    });
    await this.invalidateCache();
    return { success: true };
  }

  async createRelation(dto: CreateHeritageRelationDto) {
    if (dto.fromEntryId === dto.toEntryId) {
      throw new BadRequestException(
        'Une fiche ne peut pas être reliée à elle-même.',
      );
    }
    const created = await this.prisma.heritageRelation.upsert({
      where: {
        fromEntryId_toEntryId_relationType: {
          fromEntryId: dto.fromEntryId,
          toEntryId: dto.toEntryId,
          relationType: dto.relationType,
        },
      },
      create: dto,
      update: {
        labelFr: dto.labelFr,
        labelMg: dto.labelMg,
        orderIndex: dto.orderIndex ?? 0,
      },
    });
    await this.invalidateCache();
    return created;
  }

  async deleteRelation(relationId: string) {
    await this.prisma.heritageRelation.delete({ where: { id: relationId } });
    await this.invalidateCache();
    return { success: true };
  }

  async linkLearningLesson(entryId: string, dto: LinkHeritageLearningDto) {
    const created = await this.prisma.heritageLearningLink.upsert({
      where: { entryId_lessonId: { entryId, lessonId: dto.lessonId } },
      create: {
        entryId,
        lessonId: dto.lessonId,
        noteFr: dto.noteFr,
        noteMg: dto.noteMg,
        orderIndex: dto.orderIndex ?? 0,
      },
      update: {
        noteFr: dto.noteFr,
        noteMg: dto.noteMg,
        orderIndex: dto.orderIndex ?? 0,
      },
    });
    await this.invalidateCache();
    return created;
  }

  async unlinkLearningLesson(entryId: string, lessonId: string) {
    await this.prisma.heritageLearningLink.delete({
      where: { entryId_lessonId: { entryId, lessonId } },
    });
    await this.invalidateCache();
    return { success: true };
  }
}
