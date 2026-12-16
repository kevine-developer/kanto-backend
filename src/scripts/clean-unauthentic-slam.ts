import 'dotenv/config';
import pg from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { Redis } from 'ioredis';
import { PrismaClient } from '../../generated/prisma/client.js';

/**
 * Script idempotent de purge et masquage des contenus Slam non authentiques (local / prod).
 *
 * Exécution :
 *   npm run clean:slam
 *   npm run clean:slam:prod
 */
async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL non définie dans l'environnement.");
  }

  const pool = new pg.Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    console.log(
      '🧹 [Clean Slam] Démarrage du nettoyage des contenus Slam non authentiques...',
    );

    // 1. Masquer et verrouiller category:slam pour les builds mobiles déjà en production
    await prisma.moduleLock.upsert({
      where: { key: 'category:slam' },
      create: {
        key: 'category:slam',
        type: 'CATEGORY',
        nameFr: 'Slam Poésie',
        nameMg: 'Slam Malagasy',
        imageUrl: null,
        bgImageUrl: null,
        isLocked: true,
        lockReason: "Contenus en attente d'authentification.",
        isVisible: false,
        minTier: 'FREE',
      },
      update: {
        isLocked: true,
        isVisible: false,
        lockReason: "Contenus en attente d'authentification.",
      },
    });
    console.log(
      '   ✅ module_locks["category:slam"] masqué (isVisible=false, isLocked=true).',
    );

    // 2. Supprimer d'éventuelles poésies catégorisées en "slam" ou correspondant aux slugs fictifs
    const deletedPoesies = await prisma.poesie.deleteMany({
      where: {
        OR: [
          { category: { equals: 'slam', mode: 'insensitive' } },
          { slug: { in: ['slam-1', 'slam-2', 'slam-3'] } },
        ],
      },
    });
    console.log(`   🗑️ Poésies Slam supprimées : ${deletedPoesies.count}`);

    // 3. Nettoyer la clé 'slam' dans info_banner_configs si présente
    const bannerConfig = await prisma.infoBannerConfig.findUnique({
      where: { id: 'default' },
    });
    if (
      bannerConfig &&
      bannerConfig.placements &&
      typeof bannerConfig.placements === 'object' &&
      !Array.isArray(bannerConfig.placements) &&
      Object.prototype.hasOwnProperty.call(bannerConfig.placements, 'slam')
    ) {
      const nextPlacements = {
        ...(bannerConfig.placements as Record<string, unknown>),
      };
      delete nextPlacements.slam;
      await prisma.infoBannerConfig.update({
        where: { id: 'default' },
        data: { placements: nextPlacements as any },
      });
      console.log('   ✅ Emplacement "slam" retiré de info_banner_configs.');
    } else {
      console.log(
        '   ℹ️ Aucun emplacement "slam" à retirer dans info_banner_configs.',
      );
    }

    // 4. Invalider le cache Redis si disponible
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    try {
      const redis = new Redis(redisUrl, { lazyConnect: true });
      await redis.connect();
      await redis.del('module_locks:public', 'info_banners:config');
      await redis.quit();
      console.log(
        '   ✅ Caches Redis module_locks:public & info_banners:config invalidés.',
      );
    } catch {
      console.log('   ℹ️ Redis non joignable — invalidation cache ignorée.');
    }

    console.log('✨ [Clean Slam] Nettoyage terminé avec succès.');
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

void main();
