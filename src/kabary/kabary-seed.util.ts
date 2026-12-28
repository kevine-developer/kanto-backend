import type { PrismaClient } from '../../generated/prisma/client.js';
import { slugify } from '../common/utils/slug.util.js';
import {
  KABARY_RASAVOLAGNA_SEED,
  type KabarySeedEntry,
} from './kabary.seed-data.js';

export interface KabarySeedStats {
  total: number;
  created: number;
  unchanged: number;
  errors: number;
}

/**
 * Synchronise de manière strictement idempotente et non destructive
 * le corpus officiel des Kabary et Rasavolagna sans écraser les données,
 * compteurs (viewCount, likesCount) ou modifications existantes.
 */
export async function seedKabaryCorpus(
  prisma: Pick<PrismaClient, 'kabary' | 'kabaryStep'>,
  entries: KabarySeedEntry[] = KABARY_RASAVOLAGNA_SEED,
): Promise<KabarySeedStats> {
  const stats: KabarySeedStats = {
    total: entries.length,
    created: 0,
    unchanged: 0,
    errors: 0,
  };

  if (typeof prisma.kabary?.findFirst !== 'function') {
    return stats;
  }

  for (const entry of entries) {
    try {
      const baseSlug = slugify(entry.title || entry.id);
      const existing = await prisma.kabary.findFirst({
        where: {
          OR: [{ id: entry.id }, { slug: baseSlug }, { title: entry.title }],
        },
        select: { id: true },
      });

      if (existing) {
        stats.unchanged++;
        continue;
      }

      let uniqueSlug = baseSlug || entry.id.toLowerCase();
      let suffix = 1;
      while (
        typeof prisma.kabary.findUnique === 'function' &&
        (await prisma.kabary.findUnique({ where: { slug: uniqueSlug } }))
      ) {
        uniqueSlug = `${baseSlug}-${suffix++}`;
      }

      const created = await prisma.kabary.create({
        data: {
          id: entry.id,
          slug: uniqueSlug,
          title: entry.title,
          titleFr: entry.titleFr,
          subtitle: entry.subtitle ?? null,
          subtitleFr: entry.subtitleFr ?? null,
          occasion: entry.occasion,
          occasionFr: entry.occasionFr ?? null,
          speakerRoleMg: entry.speakerRoleMg ?? null,
          speakerRoleFr: entry.speakerRoleFr ?? null,
          recipientRoleMg: entry.recipientRoleMg ?? null,
          recipientRoleFr: entry.recipientRoleFr ?? null,
          region: entry.region ?? null,
          illustration: entry.illustration ?? null,
          concludingProverbMg: entry.concludingProverbMg ?? null,
          concludingProverbFr: entry.concludingProverbFr ?? null,
          etiquetteNotesMg: entry.etiquetteNotesMg ?? null,
          etiquetteNotesFr: entry.etiquetteNotesFr ?? null,
          isFeatured: Boolean(entry.isFeatured),
          status: 'PUBLISHED',
        },
      });

      if (
        Array.isArray(entry.steps) &&
        entry.steps.length > 0 &&
        typeof prisma.kabaryStep?.create === 'function'
      ) {
        for (const step of entry.steps) {
          await prisma.kabaryStep.create({
            data: {
              kabaryId: created.id,
              stepNumber: step.stepNumber,
              stepNameMg: step.stepNameMg,
              stepNameFr: step.stepNameFr,
              explanationMg: step.explanationMg ?? null,
              explanationFr: step.explanationFr ?? null,
              textMg: step.textMg,
              textFr: step.textFr,
            },
          });
        }
      }

      stats.created++;
    } catch (err) {
      console.error(`⚠️ [Seed Kabary & Rasavolagna] Erreur sur "${entry.title}" :`, err);
      stats.errors++;
    }
  }

  return stats;
}
