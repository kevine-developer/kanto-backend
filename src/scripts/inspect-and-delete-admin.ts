import 'dotenv/config';
import { PrismaClient } from '../../generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🔍 Recherche des administrateurs actuels...');

  const admins = await prisma.user.findMany({
    where: { role: 'ADMIN' },
    select: { id: true, email: true, name: true, role: true, createdAt: true },
  });

  console.log(`📋 Administrateurs trouvés (${admins.length}) :`, admins);

  const targetEmail = process.env.DEFAULT_ADMIN_EMAIL?.trim();
  const deleteConditions: Array<{ role: 'ADMIN' } | { email: string }> = [
    { role: 'ADMIN' },
  ];
  if (targetEmail) {
    deleteConditions.push({ email: targetEmail });
    console.log(`🗑️ Suppression des administrateurs et de ${targetEmail}...`);
  } else {
    console.log(`🗑️ Suppression des administrateurs (rôle ADMIN)...`);
  }

  // Supprimer les utilisateurs correspondants
  const deleteResult = await prisma.user.deleteMany({
    where: {
      OR: deleteConditions,
    },
  });

  console.log(
    `✅ ${deleteResult.count} compte(s) administrateur supprimé(s) avec succès de la base de données.`,
  );
}

main()
  .catch((err) => {
    console.error('❌ Erreur lors de la suppression :', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
