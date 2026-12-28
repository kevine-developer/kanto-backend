import * as fs from 'node:fs';
import * as path from 'node:path';
import type { PrismaClient } from '../../generated/prisma/client.js';
import type { SeedCategoryStats } from './types.js';

interface RawDialectVariantInput {
  dialectName: string;
  regionSlug?: string;
  text: string;
  notes?: string;
}

interface RawDialectCorpusItem {
  id: string;
  slug: string;
  malagasy: string;
  french: string;
  meaning: string;
  example?: string;
  phonetic?: string;
  category: 'PROVERBE' | 'EXPRESSION' | 'DICTON';
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  origins: string[];
  themes: string[];
  dialectVariants: RawDialectVariantInput[];
}

function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-');
}

/**
 * Synchronise de manière strictement idempotente et non destructive
 * le corpus régional des fitenim-paritra (items + variantes dialectales reliées aux 23 régions).
 * Ne supprime jamais aucune variante existante.
 */
export async function seedDialectsCorpus(
  prisma: PrismaClient,
  seedDataDir: string,
  themeMap: Map<string, string>,
): Promise<SeedCategoryStats> {
  const stats: SeedCategoryStats = {
    category: 'Fitenim-paritra & Variantes dialectales',
    totalInFile: 0,
    created: 0,
    updated: 0,
    unchanged: 0,
    skipped: 0,
    errors: 0,
  };

  const filePath = path.join(seedDataDir, 'dialects-corpus.data.json');
  if (!fs.existsSync(filePath)) {
    return stats;
  }

  let rawItems: RawDialectCorpusItem[] = [];
  try {
    rawItems = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch (err) {
    console.error('❌ [Seed Dialects] Erreur JSON dialects-corpus.data.json:', err);
    stats.errors++;
    return stats;
  }

  stats.totalInFile = rawItems.length;

  // Préchargement non bloquant des régions existantes (slug -> id)
  const regionMap = new Map<string, string>();
  if (typeof prisma.region?.findMany === 'function') {
    const regions = await prisma.region.findMany({
      select: { id: true, slug: true, name: true },
    });
    for (const r of regions) {
      if (r.slug) regionMap.set(r.slug.toLowerCase(), r.id);
      if (r.name) regionMap.set(slugify(r.name), r.id);
    }
  }

  for (const item of rawItems) {
    try {
      const existing = await prisma.malagasyItem.findFirst({
        where: {
          OR: [
            { id: item.id },
            { slug: item.slug },
            { malagasy: { equals: item.malagasy.trim(), mode: 'insensitive' } },
          ],
        },
      });

      let targetItemId: string;
      if (existing) {
        targetItemId = existing.id;
        const needsUpdate =
          existing.french !== item.french ||
          existing.meaning !== item.meaning ||
          existing.phonetic !== (item.phonetic || null) ||
          existing.example !== (item.example || null);

        if (needsUpdate) {
          await prisma.malagasyItem.update({
            where: { id: existing.id },
            data: {
              french: item.french,
              meaning: item.meaning,
              example: item.example || null,
              phonetic: item.phonetic || null,
              origins: item.origins,
            },
          });
          stats.updated++;
        } else {
          stats.unchanged++;
        }
      } else {
        let slug = item.slug || slugify(item.malagasy);
        let suffix = 1;
        while (await prisma.malagasyItem.findUnique({ where: { slug } })) {
          slug = `${item.slug}-${suffix++}`;
        }
        const created = await prisma.malagasyItem.create({
          data: {
            id: item.id,
            slug,
            malagasy: item.malagasy,
            french: item.french,
            meaning: item.meaning,
            example: item.example || null,
            phonetic: item.phonetic || null,
            category: item.category,
            difficulty: item.difficulty,
            origins: item.origins,
            status: 'PUBLISHED',
          },
        });
        targetItemId = created.id;
        stats.created++;
      }

      // Liaison des thèmes
      for (const themeName of item.themes) {
        const tSlug = slugify(themeName);
        let themeId = themeMap.get(tSlug);
        if (!themeId) {
          const foundTheme = await prisma.theme.findFirst({
            where: { OR: [{ slug: tSlug }, { nameFr: themeName }] },
          });
          if (foundTheme) {
            themeId = foundTheme.id;
          } else {
            const createdTheme = await prisma.theme.create({
              data: { nameFr: themeName, nameMg: themeName, slug: tSlug },
            });
            themeId = createdTheme.id;
          }
          themeMap.set(tSlug, themeId);
        }

        await prisma.malagasyItemTheme.upsert({
          where: { itemId_themeId: { itemId: targetItemId, themeId } },
          update: {},
          create: { itemId: targetItemId, themeId },
        });
      }

      // Upsert idempotent des variantes dialectales (jamais de suppression)
      for (const variant of item.dialectVariants) {
        const resolvedRegionId = variant.regionSlug
          ? regionMap.get(variant.regionSlug.toLowerCase()) || null
          : null;

        const existingVariant = await prisma.dialectVariant.findFirst({
          where: {
            itemId: targetItemId,
            dialectName: { equals: variant.dialectName, mode: 'insensitive' },
          },
        });

        if (existingVariant) {
          const diff =
            existingVariant.text !== variant.text ||
            (existingVariant.notes ?? null) !== (variant.notes ?? null) ||
            (existingVariant.regionId ?? null) !== resolvedRegionId;

          if (diff) {
            await prisma.dialectVariant.update({
              where: { id: existingVariant.id },
              data: {
                text: variant.text,
                notes: variant.notes ?? null,
                regionId: resolvedRegionId,
              },
            });
          }
        } else {
          await prisma.dialectVariant.create({
            data: {
              itemId: targetItemId,
              dialectName: variant.dialectName,
              text: variant.text,
              notes: variant.notes ?? null,
              regionId: resolvedRegionId,
            },
          });
        }
      }
    } catch (err) {
      console.error(`⚠️ [Seed Dialects] Erreur sur "${item.slug}" :`, err);
      stats.errors++;
    }
  }

  // Enrichissement non destructif de deux items historiques déjà présents dans les JSON
  const canonicalLegacyVariants: Array<{
    malagasyMatch: string;
    variants: RawDialectVariantInput[];
  }> = [
    {
      malagasyMatch: 'Ny hazo tokana tsy mba ala',
      variants: [
        {
          dialectName: 'Antandroy',
          regionSlug: 'androy',
          text: 'Tsy ala ny hazo tokana',
          notes: 'Forme synthétique courante dans le Grand Sud.',
        },
        {
          dialectName: 'Betsimisaraka',
          regionSlug: 'atsinanana',
          text: 'Hazo raiky tsy mahavita ala',
          notes: 'Variation usuelle de la côte orientale.',
        },
        {
          dialectName: 'Sakalava',
          regionSlug: 'boeny',
          text: 'Kakazo raiky tsy ala',
          notes: 'Emploi du terme « kakazo » (bois/arbre) dans l’Ouest.',
        },
      ],
    },
    {
      malagasyMatch: 'Misotro ronono',
      variants: [
        {
          dialectName: 'Sakalava',
          regionSlug: 'boeny',
          text: 'Misotro tamboho',
          notes: 'Expression imagée locale équivalente.',
        },
      ],
    },
  ];

  for (const legacy of canonicalLegacyVariants) {
    try {
      const target = await prisma.malagasyItem.findFirst({
        where: { malagasy: { equals: legacy.malagasyMatch, mode: 'insensitive' } },
        select: { id: true },
      });
      if (!target) continue;

      for (const variant of legacy.variants) {
        const resolvedRegionId = variant.regionSlug
          ? regionMap.get(variant.regionSlug.toLowerCase()) || null
          : null;
        const existingVar = await prisma.dialectVariant.findFirst({
          where: {
            itemId: target.id,
            dialectName: { equals: variant.dialectName, mode: 'insensitive' },
          },
        });
        if (!existingVar) {
          await prisma.dialectVariant.create({
            data: {
              itemId: target.id,
              dialectName: variant.dialectName,
              text: variant.text,
              notes: variant.notes ?? null,
              regionId: resolvedRegionId,
            },
          });
        } else if (!existingVar.regionId && resolvedRegionId) {
          await prisma.dialectVariant.update({
            where: { id: existingVar.id },
            data: {
              regionId: resolvedRegionId,
              notes: existingVar.notes || variant.notes || null,
            },
          });
        }
      }
    } catch (err) {
      console.error(`⚠️ [Seed Dialects] Enrichissement item historique :`, err);
    }
  }

  return stats;
}
