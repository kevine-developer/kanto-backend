import { Logger } from '@nestjs/common';
import fs from 'node:fs';
import path from 'node:path';
import {
  ContentLocale,
  EpistemicStatus,
  HeritageEntryType,
  HeritageTranslationStatus,
  PrismaClient,
  SourceReliabilityTier,
  SourceType,
} from '../../../generated/prisma/client.js';
import { MADAGASCAR_23_REGIONS } from './regions-23.data.js';
import { EXTRA_VERIFIED_SOURCES } from './sources-verified.data.js';
import {
  HERITAGE_V2_CATEGORIES,
  HERITAGE_V2_ENTRIES,
  HERITAGE_V2_RELATIONS,
} from './patrimoine-corpus.data.js';

export interface SeedReportCounters {
  regionsCreated: number;
  regionsUpdated: number;
  sourcesCreated: number;
  sourcesUpdated: number;
  categoriesCreated: number;
  categoriesUpdated: number;
  entriesCreated: number;
  entriesUpdated: number;
  entriesUnchanged: number;
  translationsCreated: number;
  translationsUpdated: number;
  legacySynced: number;
  relationsLinked: number;
  lessonsLinked: number;
  quizzesLinked: number;
}

/**
 * Moteur de peuplement strictement idempotent du Patrimoine & Atlas V2.
 * Préserve intégralement les données existantes (favoris, likes, compteurs de vues,
 * progressions, anciens enregistrements) et évite toute suppression destructive.
 */
export async function runIdempotentHeritageV2Seed(
  prisma: PrismaClient,
  logger: Logger = new Logger('HeritageV2Seed'),
): Promise<SeedReportCounters> {
  const report: SeedReportCounters = {
    regionsCreated: 0,
    regionsUpdated: 0,
    sourcesCreated: 0,
    sourcesUpdated: 0,
    categoriesCreated: 0,
    categoriesUpdated: 0,
    entriesCreated: 0,
    entriesUpdated: 0,
    entriesUnchanged: 0,
    translationsCreated: 0,
    translationsUpdated: 0,
    legacySynced: 0,
    relationsLinked: 0,
    lessonsLinked: 0,
    quizzesLinked: 0,
  };

  // ─── 1. 23 Régions officielles (conservation des régions dialectales existantes) ──
  const regionMap = new Map<string, string>();
  for (const reg of MADAGASCAR_23_REGIONS) {
    const existing = await prisma.region.findFirst({
      where: {
        OR: [{ code: reg.code }, { slug: reg.slug }, { name: reg.name }],
      },
    });
    if (existing) {
      await prisma.region.update({
        where: { id: existing.id },
        data: {
          code: reg.code,
          slug: reg.slug,
          capital: reg.capital,
          provinceCode: reg.provinceCode,
          provinceName: reg.provinceName,
          districts: reg.districts,
          areaKm2: reg.areaKm2,
          latitude: reg.latitude,
          longitude: reg.longitude,
          svgRegionId: reg.svgRegionId,
          orderIndex: reg.orderIndex,
          description: reg.descriptionFr,
        },
      });
      regionMap.set(reg.name, existing.id);
      report.regionsUpdated += 1;
    } else {
      const created = await prisma.region.create({
        data: {
          name: reg.name,
          code: reg.code,
          slug: reg.slug,
          capital: reg.capital,
          provinceCode: reg.provinceCode,
          provinceName: reg.provinceName,
          districts: reg.districts,
          areaKm2: reg.areaKm2,
          latitude: reg.latitude,
          longitude: reg.longitude,
          svgRegionId: reg.svgRegionId,
          orderIndex: reg.orderIndex,
          description: reg.descriptionFr,
        },
      });
      regionMap.set(reg.name, created.id);
      report.regionsCreated += 1;
    }
  }

  // ─── 2. Catalogue vérifié de Sources (sources-references.json + sources historiques) ──
  const sourceMap = new Map<string, string>();
  const refPath = path.resolve(
    process.cwd(),
    'prisma',
    'seed-data',
    'sources-references.json',
  );
  if (fs.existsSync(refPath)) {
    const raw = JSON.parse(fs.readFileSync(refPath, 'utf-8')) as {
      sources?: {
        id: string;
        organization: string;
        title: string;
        url?: string;
        verifiedAt?: string;
        verifiedFact?: string;
      }[];
    };
    for (const src of raw.sources || []) {
      const existing = await prisma.source.findUnique({
        where: { code: src.id },
      });
      if (existing) {
        await prisma.source.update({
          where: { id: existing.id },
          data: {
            title: src.title,
            authorOrOrg: src.organization,
            url: src.url,
            notes: src.verifiedFact,
          },
        });
        sourceMap.set(src.id, existing.id);
        report.sourcesUpdated += 1;
      } else {
        const created = await prisma.source.create({
          data: {
            code: src.id,
            title: src.title,
            authorOrOrg: src.organization,
            url: src.url,
            sourceType: SourceType.INSTITUTION,
            reliabilityTier: SourceReliabilityTier.ACADEMIC_VERIFIED,
            verifiedAt: src.verifiedAt ? new Date(src.verifiedAt) : new Date(),
            notes: src.verifiedFact,
          },
        });
        sourceMap.set(src.id, created.id);
        report.sourcesCreated += 1;
      }
    }
  }

  for (const extra of EXTRA_VERIFIED_SOURCES) {
    const existing = await prisma.source.findUnique({
      where: { code: extra.code },
    });
    if (existing) {
      await prisma.source.update({
        where: { id: existing.id },
        data: {
          title: extra.title,
          authorOrOrg: extra.authorOrOrg,
          publicationYear: extra.publicationYear,
          sourceType: extra.sourceType,
          reliabilityTier: extra.reliabilityTier,
          url: extra.url,
          isbnOrRef: extra.isbnOrRef,
          notes: extra.notes,
        },
      });
      sourceMap.set(extra.code, existing.id);
      report.sourcesUpdated += 1;
    } else {
      const created = await prisma.source.create({
        data: {
          ...extra,
          verifiedAt: new Date(),
        },
      });
      sourceMap.set(extra.code, created.id);
      report.sourcesCreated += 1;
    }
  }

  // ─── 3. Catégories des 5 Pôles ─────────────────────────────────────────────
  const categoryMap = new Map<string, string>();
  for (const cat of HERITAGE_V2_CATEGORIES) {
    const existing = await prisma.heritageCategory.findUnique({
      where: { slug: cat.slug },
    });
    if (existing) {
      await prisma.heritageCategory.update({
        where: { id: existing.id },
        data: {
          pole: cat.pole,
          titleFr: cat.titleFr,
          titleMg: cat.titleMg,
          subtitleFr: cat.subtitleFr,
          subtitleMg: cat.subtitleMg,
          descriptionFr: cat.descriptionFr,
          descriptionMg: cat.descriptionMg,
          icon: cat.icon,
          accentColor: cat.accentColor,
          defaultLayout: cat.defaultLayout,
          orderIndex: cat.orderIndex,
          isActive: true,
        },
      });
      categoryMap.set(cat.slug, existing.id);
      report.categoriesUpdated += 1;
    } else {
      const created = await prisma.heritageCategory.create({
        data: {
          slug: cat.slug,
          pole: cat.pole,
          titleFr: cat.titleFr,
          titleMg: cat.titleMg,
          subtitleFr: cat.subtitleFr,
          subtitleMg: cat.subtitleMg,
          descriptionFr: cat.descriptionFr,
          descriptionMg: cat.descriptionMg,
          icon: cat.icon,
          accentColor: cat.accentColor,
          defaultLayout: cat.defaultLayout,
          orderIndex: cat.orderIndex,
          isActive: true,
        },
      });
      categoryMap.set(cat.slug, created.id);
      report.categoriesCreated += 1;
    }
  }

  // Préchargement des auteurs, contes et leçons pour les passerelles transversales
  const [authors, contes, lessons] = await Promise.all([
    prisma.author.findMany({ select: { id: true, name: true } }),
    prisma.conte.findMany({ select: { id: true, slug: true } }),
    prisma.learningLesson.findMany({ select: { id: true, slug: true } }),
  ]);
  const authorByName = new Map(authors.map((a) => [a.name, a.id]));
  const conteBySlug = new Map(contes.map((c) => [c.slug, c.id]));
  const lessonBySlug = new Map(lessons.map((l) => [l.slug, l.id]));

  // ─── 4. Fiches vérifiées du corpus V2 (Pôles A → E) ────────────────────────
  const entryIdBySlug = new Map<string, string>();
  const now = new Date();

  const upsertTranslationSafely = async (
    entryId: string,
    locale: ContentLocale,
    block: {
      status: HeritageTranslationStatus;
      title: string;
      subtitle?: string | null;
      summary: string;
      keyFacts?: string[];
      epistemicNote?: string | null;
      sections?: unknown[];
    },
  ) => {
    const existing = await prisma.heritageEntryTranslation.findUnique({
      where: { entryId_locale: { entryId, locale } },
    });
    if (!existing) {
      await prisma.heritageEntryTranslation.create({
        data: {
          entryId,
          locale,
          status: block.status,
          title: block.title,
          subtitle: block.subtitle ?? null,
          summary: block.summary,
          keyFacts: block.keyFacts || [],
          epistemicNote: block.epistemicNote ?? null,
          sections: (block.sections || []) as any,
          publishedAt:
            block.status === HeritageTranslationStatus.PUBLISHED ? now : null,
        },
      });
      report.translationsCreated += 1;
    } else if (
      existing.summary !== block.summary ||
      existing.title !== block.title
    ) {
      await prisma.heritageEntryTranslation.update({
        where: { id: existing.id },
        data: {
          title: block.title,
          subtitle: block.subtitle ?? null,
          summary: block.summary,
          keyFacts: block.keyFacts || [],
          epistemicNote: block.epistemicNote ?? null,
          sections: (block.sections || []) as any,
          status: existing.status, // Préserver le statut éventuel géré en admin
        },
      });
      report.translationsUpdated += 1;
    }
  };

  for (const item of HERITAGE_V2_ENTRIES) {
    const categoryId = categoryMap.get(item.categorySlug);
    if (!categoryId) continue;

    const regionId = item.regionName ? regionMap.get(item.regionName) : null;
    const authorId = item.authorName ? authorByName.get(item.authorName) : null;
    const linkedConteId = item.conteSlug
      ? conteBySlug.get(item.conteSlug)
      : null;

    const existing = await prisma.heritageEntry.findUnique({
      where: { slug: item.slug },
    });

    let entryId: string;
    if (existing) {
      await prisma.heritageEntry.update({
        where: { id: existing.id },
        data: {
          categoryId,
          entryType: item.entryType,
          epistemicStatus: item.epistemicStatus,
          era: item.era,
          startYear: item.startYear,
          endYear: item.endYear,
          displayPeriod: item.displayPeriod,
          regionId,
          latitude: item.latitude,
          longitude: item.longitude,
          authorId,
          linkedConteId,
          metadata: (item.metadata || {}) as any,
          isFeatured: item.isFeatured ?? false,
          orderIndex: item.orderIndex,
        },
      });
      entryId = existing.id;
      report.entriesUpdated += 1;
    } else {
      const created = await prisma.heritageEntry.create({
        data: {
          slug: item.slug,
          categoryId,
          entryType: item.entryType,
          epistemicStatus: item.epistemicStatus,
          era: item.era,
          startYear: item.startYear,
          endYear: item.endYear,
          displayPeriod: item.displayPeriod,
          regionId,
          latitude: item.latitude,
          longitude: item.longitude,
          authorId,
          linkedConteId,
          metadata: (item.metadata || {}) as any,
          isFeatured: item.isFeatured ?? false,
          orderIndex: item.orderIndex,
        },
      });
      entryId = created.id;
      report.entriesCreated += 1;
    }

    entryIdBySlug.set(item.slug, entryId);

    // Liaison des sources
    for (let i = 0; i < item.sourceCodes.length; i++) {
      const srcRef = item.sourceCodes[i];
      const sourceId = sourceMap.get(srcRef.code);
      if (!sourceId) continue;
      await prisma.heritageEntrySource.upsert({
        where: { entryId_sourceId: { entryId, sourceId } },
        create: {
          entryId,
          sourceId,
          citationDetail: srcRef.detail,
          orderIndex: i,
        },
        update: {
          citationDetail: srcRef.detail,
          orderIndex: i,
        },
      });
    }

    await upsertTranslationSafely(entryId, ContentLocale.FR, item.fr);
    await upsertTranslationSafely(entryId, ContentLocale.MG, item.mg);

    // Liaison avec les leçons Apprendre existantes
    for (let i = 0; i < (item.lessonSlugs || []).length; i++) {
      const lessonId = lessonBySlug.get(item.lessonSlugs![i]);
      if (!lessonId) continue;
      await prisma.heritageLearningLink.upsert({
        where: { entryId_lessonId: { entryId, lessonId } },
        create: { entryId, lessonId, orderIndex: i },
        update: { orderIndex: i },
      });
      report.lessonsLinked += 1;
    }
  }

  // ─── 5. Fiches géographiques automatiques des 23 Régions officielles ──────
  const regionsCategoryId = categoryMap.get('provinces-et-regions');
  const srcRegionsId = sourceMap.get('SRC-11');
  if (regionsCategoryId) {
    for (const reg of MADAGASCAR_23_REGIONS) {
      const slug = `region-${reg.slug}`;
      const regionId = regionMap.get(reg.name);
      const existing = await prisma.heritageEntry.findUnique({
        where: { slug },
      });
      let entryId: string;
      if (existing) {
        entryId = existing.id;
        report.entriesUnchanged += 1;
      } else {
        const created = await prisma.heritageEntry.create({
          data: {
            slug,
            categoryId: regionsCategoryId,
            entryType: HeritageEntryType.REGION,
            epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
            era: reg.provinceName,
            regionId,
            latitude: reg.latitude,
            longitude: reg.longitude,
            metadata: {
              regionCode: reg.code,
              capital: reg.capital,
              provinceCode: reg.provinceCode,
              provinceName: reg.provinceName,
              districts: reg.districts,
              areaKm2: reg.areaKm2,
            },
            orderIndex: reg.orderIndex + 20,
          },
        });
        entryId = created.id;
        report.entriesCreated += 1;
      }

      if (srcRegionsId) {
        await prisma.heritageEntrySource.upsert({
          where: { entryId_sourceId: { entryId, sourceId: srcRegionsId } },
          create: {
            entryId,
            sourceId: srcRegionsId,
            citationDetail: 'CTD — 6 provinces et régions officielles',
          },
          update: {},
        });
      }

      await upsertTranslationSafely(entryId, ContentLocale.FR, {
        status: HeritageTranslationStatus.PUBLISHED,
        title: `Région ${reg.name}`,
        subtitle: `Chef-lieu : ${reg.capital} — ${reg.provinceName}`,
        summary: reg.descriptionFr,
        keyFacts: [
          `Chef-lieu : ${reg.capital}`,
          `Superficie : ${reg.areaKm2.toLocaleString('fr-FR')} km²`,
          `Districts (${reg.districts.length}) : ${reg.districts.join(', ')}`,
        ],
        sections: [],
      });

      await upsertTranslationSafely(entryId, ContentLocale.MG, {
        status: HeritageTranslationStatus.PUBLISHED,
        title: `Faritra ${reg.name}`,
        subtitle: `Renivohitra : ${reg.capital}`,
        summary: reg.descriptionMg,
        keyFacts: [
          `Renivohitra : ${reg.capital}`,
          `Velarana : ${reg.areaKm2.toLocaleString('fr-FR')} km²`,
          `Distrika (${reg.districts.length}) : ${reg.districts.join(', ')}`,
        ],
        sections: [],
      });
    }
  }

  // ─── 6. Passerelle de synchronisation non destructive depuis l'existant ─────
  // Présidents, Billets, Dates historiques, Blasons des provinces, Nature, Emblèmes
  const srcBanknoteId = sourceMap.get('SRC-HIST-06');
  const srcConstitutionId = sourceMap.get('SRC-SYM-01');

  const parseYearRange = (
    period?: string | null,
  ): { startYear: number | null; endYear: number | null } => {
    if (!period) return { startYear: null, endYear: null };
    const matches = period.match(/\d{4}/g);
    if (!matches || matches.length === 0) {
      return { startYear: null, endYear: null };
    }
    const start = Number(matches[0]);
    const end =
      matches.length > 1
        ? Number(matches[matches.length - 1])
        : /présent|actuel|en cours/i.test(period)
          ? 2026
          : start;
    return {
      startYear: Number.isFinite(start) ? start : null,
      endYear: Number.isFinite(end) ? end : null,
    };
  };

  // A. Présidents existants -> catégorie `presidents-republiques`
  const presCatId = categoryMap.get('presidents-republiques');
  if (presCatId) {
    const presidents = await prisma.president.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { orderIndex: 'asc' },
    });
    for (const p of presidents) {
      const span = parseYearRange(p.period);
      const authorId = authorByName.get(p.name) || null;
      const legacy = await prisma.heritageEntry.findUnique({
        where: {
          legacySourceTable_legacySourceId: {
            legacySourceTable: 'presidents',
            legacySourceId: p.id,
          },
        },
      });
      const entry = legacy
        ? legacy
        : await prisma.heritageEntry.create({
            data: {
              slug: `president-${p.id}`,
              categoryId: presCatId,
              entryType: HeritageEntryType.PRESIDENT,
              epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
              era: p.republic,
              startYear: span.startYear,
              endYear: span.endYear,
              displayPeriod: p.period,
              imageUrl: p.imageUrl,
              authorId,
              legacySourceTable: 'presidents',
              legacySourceId: p.id,
              metadata: {
                republic: p.republic,
                republicMg: p.republicMg,
                badgeColor: p.badgeColor,
              },
              orderIndex: p.orderIndex,
            },
          });

      if (srcConstitutionId) {
        await prisma.heritageEntrySource.upsert({
          where: {
            entryId_sourceId: {
              entryId: entry.id,
              sourceId: srcConstitutionId,
            },
          },
          create: { entryId: entry.id, sourceId: srcConstitutionId },
          update: {},
        });
      }

      await upsertTranslationSafely(entry.id, ContentLocale.FR, {
        status: HeritageTranslationStatus.PUBLISHED,
        title: p.name,
        subtitle: `${p.titleFr} — ${p.republic}`,
        summary: p.bioFr,
        keyFacts: p.achievementsFr || [],
        sections: p.quoteFr
          ? [{ type: 'quote', title: 'Citation historique', body: p.quoteFr }]
          : [],
      });
      await upsertTranslationSafely(entry.id, ContentLocale.MG, {
        status: HeritageTranslationStatus.PUBLISHED,
        title: p.name,
        subtitle: `${p.titleMg} — ${p.republicMg}`,
        summary: p.bioMg,
        keyFacts: p.achievementsMg || [],
        sections: p.quoteMg
          ? [{ type: 'quote', title: 'Teny manan-tantara', body: p.quoteMg }]
          : [],
      });
      report.legacySynced += 1;

      // Relier les quiz existants rattachés à ce président
      const [cUpd, tfUpd] = await Promise.all([
        prisma.civicQuizQuestion.updateMany({
          where: { contentSourceId: p.id, heritageEntryId: null },
          data: { heritageEntryId: entry.id },
        }),
        prisma.trueFalseQuestion.updateMany({
          where: { contentSourceId: p.id, heritageEntryId: null },
          data: { heritageEntryId: entry.id },
        }),
      ]);
      report.quizzesLinked += cUpd.count + tfUpd.count;
    }
  }

  // B. Billets existants -> catégorie `musee-des-billets`
  const bankCatId = categoryMap.get('musee-des-billets');
  if (bankCatId) {
    const banknotes = await prisma.banknote.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { orderIndex: 'asc' },
    });
    for (const b of banknotes) {
      const span = parseYearRange(b.period);
      const legacy = await prisma.heritageEntry.findUnique({
        where: {
          legacySourceTable_legacySourceId: {
            legacySourceTable: 'banknotes',
            legacySourceId: b.id,
          },
        },
      });
      const entry = legacy
        ? legacy
        : await prisma.heritageEntry.create({
            data: {
              slug: `billet-${b.id}`,
              categoryId: bankCatId,
              entryType: HeritageEntryType.BANKNOTE,
              epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
              era: b.seriesLabelFr,
              startYear: span.startYear,
              endYear: span.endYear,
              displayPeriod: b.period,
              imageUrl: b.imageUrl,
              imageUrlVerso: b.imageUrlVerso,
              legacySourceTable: 'banknotes',
              legacySourceId: b.id,
              metadata: {
                valueAriary: b.valueAriary,
                valueFmg: b.valueFmg,
                series: b.series,
                colorLight: b.colorLight,
              },
              orderIndex: b.orderIndex,
            },
          });

      if (srcBanknoteId) {
        await prisma.heritageEntrySource.upsert({
          where: {
            entryId_sourceId: { entryId: entry.id, sourceId: srcBanknoteId },
          },
          create: { entryId: entry.id, sourceId: srcBanknoteId },
          update: {},
        });
      }

      await upsertTranslationSafely(entry.id, ContentLocale.FR, {
        status: HeritageTranslationStatus.PUBLISHED,
        title: b.titleFr,
        subtitle: `${b.seriesLabelFr} (${b.period})`,
        summary:
          b.symbolismFr ||
          b.obverseDescriptionFr ||
          `${b.titleFr} émis sous la série ${b.seriesLabelFr}.`,
        keyFacts: [
          `Valeur : ${b.valueAriary} Ariary (${b.valueFmg} FMG)`,
          ...(b.securityFeaturesFr || []),
        ],
        sections: [
          ...(b.obverseDescriptionFr
            ? [
                {
                  type: 'facts' as const,
                  title: 'Recto (Avers)',
                  body: b.obverseDescriptionFr,
                },
              ]
            : []),
          ...(b.reverseDescriptionFr
            ? [
                {
                  type: 'heritage' as const,
                  title: 'Verso (Revers)',
                  body: b.reverseDescriptionFr,
                },
              ]
            : []),
        ],
      });
      await upsertTranslationSafely(entry.id, ContentLocale.MG, {
        status: HeritageTranslationStatus.PUBLISHED,
        title: b.titleMg,
        subtitle: `${b.seriesLabelMg} (${b.period})`,
        summary:
          b.symbolismMg ||
          b.obverseDescriptionMg ||
          `${b.titleMg} (${b.period}).`,
        keyFacts: [`Sandany : ${b.valueAriary} Ariary (${b.valueFmg} FMG)`],
        sections: [],
      });
      report.legacySynced += 1;
    }
  }

  // C. Grandes Dates Historiques existantes -> `grandes-dates-historiques`
  const dateCatId = categoryMap.get('grandes-dates-historiques');
  if (dateCatId) {
    const dates = await prisma.historyDate.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { orderIndex: 'asc' },
    });
    for (const d of dates) {
      const span = parseYearRange(d.year);
      const legacy = await prisma.heritageEntry.findUnique({
        where: {
          legacySourceTable_legacySourceId: {
            legacySourceTable: 'history_dates',
            legacySourceId: d.id,
          },
        },
      });
      const entry = legacy
        ? legacy
        : await prisma.heritageEntry.create({
            data: {
              slug: `date-${d.id}`,
              categoryId: dateCatId,
              entryType: HeritageEntryType.HISTORICAL_DATE,
              epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
              era: d.era,
              startYear: span.startYear,
              endYear: span.endYear,
              displayPeriod: d.exactDate || d.year,
              imageUrl: d.imageUrl,
              legacySourceTable: 'history_dates',
              legacySourceId: d.id,
              orderIndex: d.orderIndex,
            },
          });

      if (srcConstitutionId) {
        await prisma.heritageEntrySource.upsert({
          where: {
            entryId_sourceId: {
              entryId: entry.id,
              sourceId: srcConstitutionId,
            },
          },
          create: { entryId: entry.id, sourceId: srcConstitutionId },
          update: {},
        });
      }

      await upsertTranslationSafely(entry.id, ContentLocale.FR, {
        status: HeritageTranslationStatus.PUBLISHED,
        title: d.titleFr,
        subtitle: `${d.exactDate} — ${d.era}`,
        summary: d.summaryFr,
        keyFacts: [d.impactFr],
        sections: [
          { type: 'heritage', title: 'Portée historique', body: d.impactFr },
        ],
      });
      await upsertTranslationSafely(entry.id, ContentLocale.MG, {
        status: HeritageTranslationStatus.PUBLISHED,
        title: d.titleMg,
        subtitle: `${d.exactDate} — ${d.era}`,
        summary: d.summaryMg,
        keyFacts: [d.impactMg],
        sections: [
          {
            type: 'heritage',
            title: 'Akony teo amin’ny tantara',
            body: d.impactMg,
          },
        ],
      });
      report.legacySynced += 1;
    }
  }

  // D. Blasons des provinces -> `provinces-et-regions`
  if (regionsCategoryId) {
    const blasons = await prisma.provinceBlason.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { orderIndex: 'asc' },
    });
    for (const pb of blasons) {
      const legacy = await prisma.heritageEntry.findUnique({
        where: {
          legacySourceTable_legacySourceId: {
            legacySourceTable: 'province_blasons',
            legacySourceId: pb.id,
          },
        },
      });
      const entry = legacy
        ? legacy
        : await prisma.heritageEntry.create({
            data: {
              slug: `province-${pb.id}`,
              categoryId: regionsCategoryId,
              entryType: HeritageEntryType.PROVINCE,
              epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
              era: '6 Provinces historiques',
              imageUrl: pb.imageUrl,
              legacySourceTable: 'province_blasons',
              legacySourceId: pb.id,
              metadata: {
                province: pb.province,
                chefLieu: pb.chefLieu,
                color: pb.color,
              },
              orderIndex: pb.orderIndex,
            },
          });

      if (srcRegionsId) {
        await prisma.heritageEntrySource.upsert({
          where: {
            entryId_sourceId: { entryId: entry.id, sourceId: srcRegionsId },
          },
          create: { entryId: entry.id, sourceId: srcRegionsId },
          update: {},
        });
      }

      await upsertTranslationSafely(entry.id, ContentLocale.FR, {
        status: HeritageTranslationStatus.PUBLISHED,
        title: pb.titleFr,
        subtitle: `Chef-lieu : ${pb.chefLieu}`,
        summary: pb.descriptionFr,
        keyFacts: pb.keyFactsFr || [],
        sections: [],
      });
      await upsertTranslationSafely(entry.id, ContentLocale.MG, {
        status: HeritageTranslationStatus.PUBLISHED,
        title: pb.titleMg,
        subtitle: `Renivohitra : ${pb.chefLieu}`,
        summary: pb.descriptionMg,
        keyFacts: pb.keyFactsMg || [],
        sections: [],
      });
      report.legacySynced += 1;
    }
  }

  // E. Emblèmes Naturels existants -> `parcs-nationaux-et-especes`
  const natureCatId = categoryMap.get('parcs-nationaux-et-especes');
  const srcNatureId = sourceMap.get('SRC-09') || sourceMap.get('SRC-23');
  if (natureCatId) {
    const natures = await prisma.natureEmblem.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { orderIndex: 'asc' },
    });
    for (const n of natures) {
      const legacy = await prisma.heritageEntry.findUnique({
        where: {
          legacySourceTable_legacySourceId: {
            legacySourceTable: 'nature_emblems',
            legacySourceId: n.id,
          },
        },
      });
      const entry = legacy
        ? legacy
        : await prisma.heritageEntry.create({
            data: {
              slug: `nature-${n.id}`,
              categoryId: natureCatId,
              entryType: HeritageEntryType.ENDEMIC_SPECIES,
              epistemicStatus: EpistemicStatus.HISTORICAL_FACT,
              era: 'Patrimoine biologique',
              imageUrl: n.imageUrl,
              legacySourceTable: 'nature_emblems',
              legacySourceId: n.id,
              metadata: {
                scientificName: n.scientificName,
                natureType: n.type,
              },
              orderIndex: n.orderIndex + 10,
            },
          });

      if (srcNatureId) {
        await prisma.heritageEntrySource.upsert({
          where: {
            entryId_sourceId: { entryId: entry.id, sourceId: srcNatureId },
          },
          create: { entryId: entry.id, sourceId: srcNatureId },
          update: {},
        });
      }

      await upsertTranslationSafely(entry.id, ContentLocale.FR, {
        status: HeritageTranslationStatus.PUBLISHED,
        title: n.nameFr,
        subtitle: n.scientificName,
        summary: n.descriptionFr,
        keyFacts: [n.culturalRoleFr, n.proverbFr].filter((x): x is string =>
          Boolean(x),
        ),
        sections: [
          { type: 'heritage', title: 'Rôle culturel', body: n.culturalRoleFr },
        ],
      });
      await upsertTranslationSafely(entry.id, ContentLocale.MG, {
        status: HeritageTranslationStatus.PUBLISHED,
        title: n.nameMg,
        subtitle: n.scientificName,
        summary: n.descriptionMg,
        keyFacts: [n.culturalRoleMg, n.proverbMg].filter((x): x is string =>
          Boolean(x),
        ),
        sections: [
          {
            type: 'heritage',
            title: 'Toerana ara-kolontsaina',
            body: n.culturalRoleMg,
          },
        ],
      });
      report.legacySynced += 1;
    }
  }

  // ─── 7. Relations typées entre fiches ──────────────────────────────────────
  for (let i = 0; i < HERITAGE_V2_RELATIONS.length; i++) {
    const rel = HERITAGE_V2_RELATIONS[i];
    const fromEntryId = entryIdBySlug.get(rel.fromSlug);
    const toEntryId = entryIdBySlug.get(rel.toSlug);
    if (!fromEntryId || !toEntryId) continue;

    await prisma.heritageRelation.upsert({
      where: {
        fromEntryId_toEntryId_relationType: {
          fromEntryId,
          toEntryId,
          relationType: rel.relationType,
        },
      },
      create: {
        fromEntryId,
        toEntryId,
        relationType: rel.relationType,
        labelFr: rel.labelFr,
        labelMg: rel.labelMg,
        orderIndex: i,
      },
      update: {
        labelFr: rel.labelFr,
        labelMg: rel.labelMg,
        orderIndex: i,
      },
    });
    report.relationsLinked += 1;
  }

  // ─── 8. Quiz liés directement à quelques fiches phares (si aucun présent) ──
  const flagEntryId = entryIdBySlug.get('drapeau-national-madagascar');
  if (flagEntryId) {
    const flagQuizId = 'hv2-quiz-drapeau-1958';
    await prisma.civicQuizQuestion.upsert({
      where: { id: flagQuizId },
      create: {
        id: flagQuizId,
        category: 'symboles_identite',
        prompt:
          'À quelle date le drapeau tricolore blanc, rouge et vert de Madagascar a-t-il été officiellement adopté ?',
        choices: [
          '14 octobre 1958',
          '26 juin 1960',
          '27 avril 1959',
          '29 mars 1947',
        ],
        answerIndex: 0,
        explanation:
          'Le drapeau national a été adopté le 14 octobre 1958, jour de la proclamation de la République Malgache.',
        explanationMg:
          "Tamin'ny 14 Oktobra 1958 no nankatoavana ny sainam-pirenena malagasy.",
        sourceReference: 'Constitution de Madagascar, Article 4',
        heritageEntryId: flagEntryId,
        status: 'PUBLISHED',
      },
      update: {
        heritageEntryId: flagEntryId,
      },
    });
    report.quizzesLinked += 1;
  }

  const andriaEntryId = entryIdBySlug.get('andrianampoinimerina');
  if (andriaEntryId) {
    const andriaQuizId = 'hv2-quiz-andrianampoinimerina';
    await prisma.civicQuizQuestion.upsert({
      where: { id: andriaQuizId },
      create: {
        id: andriaQuizId,
        category: 'histoire_royaumes',
        prompt:
          'Quelle célèbre maxime résumait le projet territorial du roi Andrianampoinimerina ?',
        choices: [
          '« Ny ranomasina no valam-parihiko »',
          '« Fitiavana – Tanindrazana – Fandrosoana »',
          '« Tany malalaka sy madio »',
          '« Aza ny lohasaha no jeren-ko avo »',
        ],
        answerIndex: 0,
        explanation:
          '« Ny ranomasina no valam-parihiko » (La mer est la limite de ma rizière) exprimait sa vision d’unification insulaire et d’ordre agraire.',
        explanationMg:
          '« Ny ranomasina no valam-parihiko » no teny filamatra naneho ny firaisankinan’ny nosy.',
        sourceReference:
          'Tantara ny Andriana — R.P. Callet / Académie Malgache',
        heritageEntryId: andriaEntryId,
        status: 'PUBLISHED',
      },
      update: {
        heritageEntryId: andriaEntryId,
      },
    });
    report.quizzesLinked += 1;
  }

  logger.log(
    `[HeritageV2Seed] Rapport idempotent : régions +${report.regionsCreated}/~${report.regionsUpdated}, sources +${report.sourcesCreated}/~${report.sourcesUpdated}, fiches +${report.entriesCreated}/~${report.entriesUpdated}, sync legacy=${report.legacySynced}, relations=${report.relationsLinked}`,
  );

  return report;
}
