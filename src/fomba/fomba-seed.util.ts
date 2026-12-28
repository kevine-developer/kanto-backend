import type { PrismaClient } from '../../generated/prisma/client.js';
import { FOMBA_SEED_PROTOCOLS } from './fomba.seed-data.js';

export interface FombaSeedStats {
  total: number;
  created: number;
  updated: number;
  unchanged: number;
  errors: number;
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(',')}]`;
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b));
    return `{${entries
      .map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

/**
 * Synchronise de manière strictement idempotente et non destructive
 * les protocoles culturels Fomba Malagasy (sans jamais supprimer d'entrées ni altérer les compteurs).
 */
export async function seedFombaProtocols(
  prisma: PrismaClient,
): Promise<FombaSeedStats> {
  const stats: FombaSeedStats = {
    total: FOMBA_SEED_PROTOCOLS.length,
    created: 0,
    updated: 0,
    unchanged: 0,
    errors: 0,
  };

  if (typeof prisma.fombaProtocol?.findUnique !== 'function') {
    return stats;
  }

  for (const protocol of FOMBA_SEED_PROTOCOLS) {
    try {
      const existing = await prisma.fombaProtocol.findUnique({
        where: { slug: protocol.slug },
      });

      const payload = {
        category: protocol.category,
        titleFr: protocol.titleFr,
        titleMg: protocol.titleMg,
        subtitleFr: protocol.subtitleFr,
        subtitleMg: protocol.subtitleMg,
        contextFr: protocol.contextFr,
        contextMg: protocol.contextMg,
        stepsJson: protocol.stepsJson as any,
        phrasesJson: protocol.phrasesJson as any,
        dosFr: protocol.dosFr,
        dosMg: protocol.dosMg,
        avoidsFr: protocol.avoidsFr,
        avoidsMg: protocol.avoidsMg,
        regionNotesFr: protocol.regionNotesFr,
        regionNotesMg: protocol.regionNotesMg,
        relatedKabarySlug: protocol.relatedKabarySlug ?? null,
        relatedTrackSlug: protocol.relatedTrackSlug ?? null,
        orderIndex: protocol.orderIndex,
        isFeatured: protocol.isFeatured,
        isPublished: true,
      };

      if (existing) {
        const isSame =
          existing.titleFr === payload.titleFr &&
          existing.titleMg === payload.titleMg &&
          (existing.subtitleFr ?? null) === payload.subtitleFr &&
          (existing.subtitleMg ?? null) === payload.subtitleMg &&
          existing.contextFr === payload.contextFr &&
          existing.contextMg === payload.contextMg &&
          existing.orderIndex === payload.orderIndex &&
          stableStringify(existing.stepsJson) === stableStringify(payload.stepsJson) &&
          stableStringify(existing.phrasesJson) === stableStringify(payload.phrasesJson);

        if (isSame) {
          stats.unchanged++;
        } else {
          await prisma.fombaProtocol.update({
            where: { id: existing.id },
            data: payload,
          });
          stats.updated++;
        }
      } else {
        await prisma.fombaProtocol.create({
          data: {
            slug: protocol.slug,
            ...payload,
          },
        });
        stats.created++;
      }
    } catch (err) {
      console.error(`⚠️ [Seed Fomba] Erreur sur "${protocol.slug}" :`, err);
      stats.errors++;
    }
  }

  return stats;
}
