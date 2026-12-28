import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import { CACHE_KEYS, CACHE_TTL } from '../common/constants/cache.constant.js';
import {
  ContentLocale,
  HeritageTranslationStatus,
} from '../../generated/prisma/client.js';
import { normalizeContentLocale } from '../heritage-v2/heritage-v2.constants.js';
import { expandOratorySearchTerms } from '../kabary/oratory-search.util.js';

export type GlobalSearchResultType =
  | 'heritage'
  | 'item'
  | 'conte'
  | 'kabary'
  | 'poesie'
  | 'recitation'
  | 'citation'
  | 'raki_teny'
  | 'lesson';

export interface GlobalSearchResultItem {
  id: string;
  slug?: string | null;
  type: GlobalSearchResultType;
  categoryLabel: string;
  title: string;
  subtitle?: string | null;
  snippet?: string | null;
  imageUrl?: string | null;
  epistemicStatus?: string | null;
  routeHint: string;
}

@Injectable()
export class SearchService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async searchAll(params: {
    q?: string;
    lang?: string;
    types?: string;
    limit?: number;
  }) {
    const query = (params.q || '').trim();
    const locale = normalizeContentLocale(params.lang);
    const limit = Math.min(30, Math.max(1, Number(params.limit) || 20));

    if (query.length < 2) {
      return {
        query,
        locale,
        total: 0,
        results: [] as GlobalSearchResultItem[],
        groupedCounts: {} as Record<string, number>,
      };
    }

    const requestedTypes = params.types
      ? (params.types
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean) as GlobalSearchResultType[])
      : null;

    const shouldQuery = (t: GlobalSearchResultType) =>
      !requestedTypes ||
      requestedTypes.length === 0 ||
      requestedTypes.includes(t);

    const cacheKey = `${CACHE_KEYS.SEARCH_GLOBAL_PREFIX}${locale}:${limit}:${requestedTypes?.join(',') || 'all'}:${query.toLowerCase()}`;
    const cached = await this.redis.get<any>(cacheKey);
    if (cached) return cached;

    const perTypeLimit = Math.max(4, Math.ceil(limit / 2));

    const [
      heritageMatches,
      itemMatches,
      conteMatches,
      kabaryMatches,
      poesieMatches,
      recitationMatches,
      citationMatches,
      rakiTenyMatches,
      lessonMatches,
    ] = await Promise.all([
      shouldQuery('heritage')
        ? this.prisma.heritageEntry.findMany({
            where: {
              translations: {
                some: {
                  status: HeritageTranslationStatus.PUBLISHED,
                  OR: [
                    { title: { contains: query, mode: 'insensitive' } },
                    { subtitle: { contains: query, mode: 'insensitive' } },
                    { summary: { contains: query, mode: 'insensitive' } },
                  ],
                },
              },
            },
            take: perTypeLimit,
            include: {
              category: true,
              translations: {
                where: { status: HeritageTranslationStatus.PUBLISHED },
              },
            },
          })
        : Promise.resolve([]),

      shouldQuery('item')
        ? this.prisma.malagasyItem.findMany({
            where: {
              status: 'PUBLISHED',
              OR: [
                { malagasy: { contains: query, mode: 'insensitive' } },
                { french: { contains: query, mode: 'insensitive' } },
                { meaning: { contains: query, mode: 'insensitive' } },
              ],
            },
            take: perTypeLimit,
            select: {
              id: true,
              slug: true,
              malagasy: true,
              french: true,
              meaning: true,
              category: true,
            },
          })
        : Promise.resolve([]),

      shouldQuery('conte')
        ? this.prisma.conte.findMany({
            where: {
              status: 'PUBLISHED',
              OR: [
                { title: { contains: query, mode: 'insensitive' } },
                { titleFr: { contains: query, mode: 'insensitive' } },
                { subtitle: { contains: query, mode: 'insensitive' } },
                { subtitleFr: { contains: query, mode: 'insensitive' } },
              ],
            },
            take: perTypeLimit,
            select: {
              id: true,
              slug: true,
              title: true,
              titleFr: true,
              subtitle: true,
              subtitleFr: true,
              illustration: true,
            },
          })
        : Promise.resolve([]),

      shouldQuery('kabary')
        ? this.prisma.kabary.findMany({
            where: {
              status: 'PUBLISHED',
              OR: expandOratorySearchTerms(query).flatMap((term) => [
                { title: { contains: term, mode: 'insensitive' } },
                { titleFr: { contains: term, mode: 'insensitive' } },
                { subtitle: { contains: term, mode: 'insensitive' } },
                { subtitleFr: { contains: term, mode: 'insensitive' } },
                { occasion: { contains: term, mode: 'insensitive' } },
                { occasionFr: { contains: term, mode: 'insensitive' } },
                { region: { contains: term, mode: 'insensitive' } },
              ]),
            },
            take: perTypeLimit,
            select: {
              id: true,
              slug: true,
              title: true,
              titleFr: true,
              occasion: true,
              occasionFr: true,
              illustration: true,
            },
          })
        : Promise.resolve([]),

      shouldQuery('poesie')
        ? this.prisma.poesie.findMany({
            where: {
              status: 'PUBLISHED',
              OR: [
                { title: { contains: query, mode: 'insensitive' } },
                { titleFr: { contains: query, mode: 'insensitive' } },
                { author: { contains: query, mode: 'insensitive' } },
              ],
            },
            take: perTypeLimit,
            select: {
              id: true,
              slug: true,
              title: true,
              titleFr: true,
              author: true,
              explanationFr: true,
            },
          })
        : Promise.resolve([]),

      shouldQuery('recitation')
        ? this.prisma.recitation.findMany({
            where: {
              status: 'PUBLISHED',
              OR: [
                { title: { contains: query, mode: 'insensitive' } },
                { titleFr: { contains: query, mode: 'insensitive' } },
                { author: { contains: query, mode: 'insensitive' } },
              ],
            },
            take: perTypeLimit,
            select: {
              id: true,
              slug: true,
              title: true,
              titleFr: true,
              author: true,
              description: true,
            },
          })
        : Promise.resolve([]),

      shouldQuery('citation')
        ? this.prisma.citation.findMany({
            where: {
              status: 'PUBLISHED',
              OR: [
                { citationMg: { contains: query, mode: 'insensitive' } },
                { citationFr: { contains: query, mode: 'insensitive' } },
                { sourceName: { contains: query, mode: 'insensitive' } },
                {
                  author: {
                    name: { contains: query, mode: 'insensitive' },
                  },
                },
              ],
            },
            take: perTypeLimit,
            include: { author: true },
          })
        : Promise.resolve([]),

      shouldQuery('raki_teny')
        ? this.prisma.rakiTenyWord.findMany({
            where: {
              status: 'PUBLISHED',
              OR: [
                { word: { contains: query, mode: 'insensitive' } },
                { meaningFr: { contains: query, mode: 'insensitive' } },
                { meaningMg: { contains: query, mode: 'insensitive' } },
              ],
            },
            take: perTypeLimit,
            select: {
              id: true,
              slug: true,
              word: true,
              meaningFr: true,
              meaningMg: true,
              rarityLabelFr: true,
            },
          })
        : Promise.resolve([]),

      shouldQuery('lesson')
        ? this.prisma.learningLesson.findMany({
            where: {
              isPublished: true,
              OR: [
                { title: { contains: query, mode: 'insensitive' } },
                { titleMg: { contains: query, mode: 'insensitive' } },
                { summary: { contains: query, mode: 'insensitive' } },
              ],
            },
            take: perTypeLimit,
            select: {
              id: true,
              slug: true,
              title: true,
              titleMg: true,
              summary: true,
              summaryMg: true,
              illustrationUrl: true,
            },
          })
        : Promise.resolve([]),
    ]);

    const results: GlobalSearchResultItem[] = [];

    for (const h of heritageMatches) {
      const tr =
        h.translations.find((t) => t.locale === locale) || h.translations[0];
      if (!tr) continue;
      results.push({
        id: h.id,
        slug: h.slug,
        type: 'heritage',
        categoryLabel:
          locale === ContentLocale.MG
            ? h.category?.titleMg || 'Vakoka'
            : h.category?.titleFr || 'Patrimoine',
        title: tr.title,
        subtitle: tr.subtitle || h.displayPeriod || h.era,
        snippet: tr.summary.slice(0, 140),
        imageUrl: h.imageUrl,
        epistemicStatus: h.epistemicStatus,
        routeHint: `/(screens)/patrimoine/entry/${h.slug}`,
      });
    }

    for (const it of itemMatches) {
      results.push({
        id: it.id,
        slug: it.slug,
        type: 'item',
        categoryLabel: it.category,
        title: locale === ContentLocale.MG ? it.malagasy : it.french,
        subtitle: locale === ContentLocale.MG ? it.french : it.malagasy,
        snippet: it.meaning.slice(0, 140),
        routeHint: `/(screens)/categoriesAllScreen/listItemAll/details/${it.id}`,
      });
    }

    for (const c of conteMatches) {
      results.push({
        id: c.id,
        slug: c.slug,
        type: 'conte',
        categoryLabel:
          locale === ContentLocale.MG ? 'Angano' : 'Conte (Angano)',
        title: locale === ContentLocale.MG ? c.title : c.titleFr,
        subtitle: locale === ContentLocale.MG ? c.subtitle : c.subtitleFr,
        imageUrl: c.illustration,
        routeHint: `/(screens)/categoriesAllScreen/conteListScreen/detailConte/${c.id}`,
      });
    }

    for (const k of kabaryMatches) {
      results.push({
        id: k.id,
        slug: k.slug,
        type: 'kabary',
        categoryLabel:
          locale === ContentLocale.MG
            ? 'Kabary & Rasavôlagna'
            : 'Kabary & Rasavolagna',
        title: locale === ContentLocale.MG ? k.title : k.titleFr,
        subtitle:
          locale === ContentLocale.MG ? k.occasion : k.occasionFr || k.occasion,
        imageUrl: k.illustration,
        routeHint: `/(screens)/categoriesAllScreen/discoursListScreen/detailDiscours/${k.id}`,
      });
    }

    for (const p of poesieMatches) {
      results.push({
        id: p.id,
        slug: p.slug,
        type: 'poesie',
        categoryLabel: locale === ContentLocale.MG ? 'Tononkalo' : 'Poésie',
        title: locale === ContentLocale.MG ? p.title : p.titleFr,
        subtitle: p.author,
        snippet: p.explanationFr?.slice(0, 140) ?? null,
        routeHint: `/(screens)/categoriesAllScreen/poesieListScreen/poesieDetail/${p.id}`,
      });
    }

    for (const r of recitationMatches) {
      results.push({
        id: r.id,
        slug: r.slug,
        type: 'recitation',
        categoryLabel: locale === ContentLocale.MG ? 'Tsianjery' : 'Récitation',
        title: locale === ContentLocale.MG ? r.title : r.titleFr,
        subtitle: r.author,
        snippet: r.description?.slice(0, 140) ?? null,
        routeHint: `/(screens)/categoriesAllScreen/recitationListScreen/recitationDetail/${r.id}`,
      });
    }

    for (const ci of citationMatches) {
      results.push({
        id: ci.id,
        type: 'citation',
        categoryLabel:
          locale === ContentLocale.MG ? "Tenin'olon-kendry" : 'Citation',
        title: locale === ContentLocale.MG ? ci.citationMg : ci.citationFr,
        subtitle: ci.author?.name || ci.sourceName,
        routeHint: `/(screens)/categoriesAllScreen/citationListScreen/detailsCitation/${ci.id}`,
      });
    }

    for (const rk of rakiTenyMatches) {
      results.push({
        id: rk.id,
        slug: rk.slug,
        type: 'raki_teny',
        categoryLabel: 'Raki-teny',
        title: rk.word,
        subtitle: rk.rarityLabelFr,
        snippet:
          locale === ContentLocale.MG
            ? rk.meaningMg.slice(0, 140)
            : rk.meaningFr.slice(0, 140),
        routeHint: `/(screens)/rakiTenyScreen/detail/${rk.id}`,
      });
    }

    for (const le of lessonMatches) {
      results.push({
        id: le.id,
        slug: le.slug,
        type: 'lesson',
        categoryLabel:
          locale === ContentLocale.MG ? 'Lesona' : 'Leçon Apprendre',
        title: locale === ContentLocale.MG ? le.titleMg : le.title,
        snippet:
          locale === ContentLocale.MG
            ? le.summaryMg?.slice(0, 140)
            : le.summary?.slice(0, 140),
        imageUrl: le.illustrationUrl,
        routeHint: `/(screens)/apprendre/lesson/${le.slug}`,
      });
    }

    const groupedCounts: Record<string, number> = {};
    for (const r of results) {
      groupedCounts[r.type] = (groupedCounts[r.type] || 0) + 1;
    }

    const response = {
      query,
      locale,
      total: results.length,
      groupedCounts,
      results: results.slice(0, limit),
    };

    await this.redis.set(cacheKey, response, CACHE_TTL.SHORT);
    return response;
  }
}
