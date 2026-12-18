import 'dotenv/config';
import { PrismaClient } from '../../generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import { runIdempotentHeritageV2Seed } from '../heritage-v2/seed/heritage-v2-seed.service.js';

async function main() {
  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
  });
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

  try {
    console.log('🚀 Lancement du seed idempotent Patrimoine & Atlas V2...');
    const report = await runIdempotentHeritageV2Seed(prisma);
    console.log(
      '✅ Seed Patrimoine V2 terminé :',
      JSON.stringify(report, null, 2),
    );
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('❌ Échec seed Patrimoine V2 :', err);
  process.exit(1);
});
