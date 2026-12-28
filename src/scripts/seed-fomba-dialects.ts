import 'dotenv/config';
import pg from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '../../generated/prisma/client.js';
import { seedDialectsCorpus } from '../../prisma/seeds/seed-dialects-corpus.js';
import { seedFombaProtocols } from '../fomba/fomba-seed.util.js';
import { syncQuizSeedCorpus } from '../civic/quiz-seed.util.js';
import { runIdempotentHeritageV2Seed } from '../heritage-v2/seed/heritage-v2-seed.service.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  try {
    const seedDataDir = path.resolve(__dirname, '../../prisma/seed-data');
    console.log('🌍 [1/4] Synchronisation Régions & Atlas V2...');
    await runIdempotentHeritageV2Seed(prisma);

    const existingThemes = await prisma.theme.findMany({
      select: { id: true, slug: true },
    });
    const themeMap = new Map(existingThemes.map((t) => [t.slug, t.id]));

    console.log('🗣️ [2/4] Synchronisation Fitenim-paritra (Dialectes & Régions)...');
    const dialectStats = await seedDialectsCorpus(prisma, seedDataDir, themeMap);
    console.log('   Résultat dialectes :', dialectStats);

    console.log('🙏 [3/4] Synchronisation Fomba Malagasy (Savoir-vivre)...');
    const fombaStats = await seedFombaProtocols(prisma);
    console.log('   Résultat Fomba :', fombaStats);

    console.log('🎯 [4/4] Synchronisation corpus Quiz (dont fitenim_paritra)...');
    const quizStats = await syncQuizSeedCorpus(prisma, { seedDataDir });
    console.log('   Résultat Quiz :', quizStats);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('❌ Échec seed Fitenim-paritra & Fomba :', err);
  process.exit(1);
});
