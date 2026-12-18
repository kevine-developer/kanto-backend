import 'dotenv/config';
import { PrismaClient } from '../../generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import { INITIAL_MISSING_WORD_LEVELS } from '../games/missing-word/seeds/missing-word.seed.js';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

function normalizeKey(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/\u00ad/g, '')
    .replace(/[’‘ʼ`]/g, "'")
    .replace(/\s+/g, ' ');
}

/**
 * Seed strictement idempotent et différentiel pour "Mot manquant".
 * - Ne supprime et ne réinitialise jamais les données existantes.
 * - Insère uniquement les niveaux/questions manquants.
 */
async function main() {
  console.log('🌱 Seed idempotent Missing Word (Mot manquant)...');

  let levelsCreated = 0;
  let levelsUnchanged = 0;
  let questionsCreated = 0;
  let questionsUpdated = 0;
  let questionsUnchanged = 0;
  let errors = 0;

  for (const lvl of INITIAL_MISSING_WORD_LEVELS) {
    try {
      let level = await prisma.missingWordLevel.findUnique({
        where: { levelNumber: lvl.levelNumber },
      });

      if (!level) {
        level = await prisma.missingWordLevel.create({
          data: {
            levelNumber: lvl.levelNumber,
            titleMg: lvl.titleMg,
            titleFr: lvl.titleFr,
            description: lvl.description,
            difficulty: lvl.difficulty,
            passThreshold: 5,
            totalQuestions: lvl.questions.length,
            status: 'PUBLISHED',
          },
        });
        levelsCreated += 1;
        console.log(
          `  ➕ Niveau ${lvl.levelNumber} créé : ${lvl.titleFr} (${lvl.titleMg})`,
        );
      } else {
        levelsUnchanged += 1;
      }

      const existingQuestions = await prisma.missingWordQuestion.findMany({
        where: { levelId: level.id },
        select: {
          id: true,
          template: true,
          correctWord: true,
          french: true,
          hint: true,
          orderIndex: true,
        },
      });

      const byKey = new Map<string, (typeof existingQuestions)[number]>();
      let nextOrder = 1;
      for (const eq of existingQuestions) {
        const key = `${normalizeKey(eq.correctWord)}__${normalizeKey(eq.french)}`;
        byKey.set(key, eq);
        nextOrder = Math.max(nextOrder, (eq.orderIndex || 0) + 1);
      }

      for (const q of lvl.questions) {
        const key = `${normalizeKey(q.correctWord)}__${normalizeKey(q.french)}`;
        const existing = byKey.get(key);

        if (!existing) {
          await prisma.missingWordQuestion.create({
            data: {
              levelId: level.id,
              orderIndex: nextOrder,
              template: q.template,
              correctWord: q.correctWord,
              choices: q.choices,
              french: q.french,
              explanation: q.explanation,
              hint: q.hint || null,
              status: 'PUBLISHED',
            },
          });
          nextOrder += 1;
          questionsCreated += 1;
        } else if (!existing.hint && q.hint) {
          // Enrichissement non destructif uniquement si le champ hint est vide en base
          await prisma.missingWordQuestion.update({
            where: { id: existing.id },
            data: { hint: q.hint },
          });
          questionsUpdated += 1;
        } else {
          questionsUnchanged += 1;
        }
      }
    } catch (err) {
      errors += 1;
      console.error(`❌ Erreur sur le niveau ${lvl.levelNumber} :`, err);
    }
  }

  console.log(
    `\n✅ Rapport Missing Word : ${levelsCreated} niveau(x) créé(s), ${levelsUnchanged} inchangé(s) | ${questionsCreated} question(s) créée(s), ${questionsUpdated} enrichie(s), ${questionsUnchanged} inchangée(s), ${errors} erreur(s).`,
  );
}

main()
  .catch((err) => {
    console.error('❌ Échec du seed Missing Word :', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
