import 'dotenv/config';
import { PrismaClient } from '../../generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import { INITIAL_WORD_PUZZLE_LEVELS } from '../games/word-puzzle/seeds/word-puzzle.seed.js';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

function normalizeKey(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[’‘ʼ`]/g, "'")
    .replace(/\s+/g, ' ');
}

/**
 * Seed strictement idempotent et différentiel pour "Remets dans l'ordre".
 * - Ne supprime et ne réinitialise jamais les données existantes.
 * - Insère uniquement les niveaux/phrases manquants.
 */
async function seed() {
  console.log('🌱 Seed idempotent WordPuzzle (Remets dans l’ordre)...');

  let levelsCreated = 0;
  let levelsUnchanged = 0;
  let sentencesCreated = 0;
  let sentencesUnchanged = 0;
  let errors = 0;

  for (const lvl of INITIAL_WORD_PUZZLE_LEVELS) {
    try {
      let level = await prisma.wordPuzzleLevel.findUnique({
        where: { levelNumber: lvl.levelNumber },
      });

      if (!level) {
        level = await prisma.wordPuzzleLevel.create({
          data: {
            levelNumber: lvl.levelNumber,
            titleMg: lvl.titleMg,
            titleFr: lvl.titleFr,
            description: lvl.description,
            difficulty: lvl.difficulty,
            passThreshold: lvl.passThreshold,
            totalSentences: lvl.sentences.length,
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

      const existingSentences = await prisma.wordPuzzleSentence.findMany({
        where: { levelId: level.id },
        select: { id: true, malagasy: true, orderIndex: true },
      });

      const existingKeys = new Set(
        existingSentences.map((s) => normalizeKey(s.malagasy)),
      );
      let nextOrder =
        existingSentences.reduce(
          (max, s) => Math.max(max, s.orderIndex || 0),
          0,
        ) + 1;

      for (const s of lvl.sentences) {
        const key = normalizeKey(s.malagasy);
        if (existingKeys.has(key)) {
          sentencesUnchanged += 1;
          continue;
        }

        await prisma.wordPuzzleSentence.create({
          data: {
            levelId: level.id,
            orderIndex: nextOrder,
            malagasy: s.malagasy,
            french: s.french,
            hint: s.hint,
            explanationMg: s.explanationMg,
            explanationFr: s.explanationFr,
            status: 'PUBLISHED',
          },
        });
        existingKeys.add(key);
        nextOrder += 1;
        sentencesCreated += 1;
      }
    } catch (err) {
      errors += 1;
      console.error(`❌ Erreur sur le niveau ${lvl.levelNumber} :`, err);
    }
  }

  console.log(
    `\n✅ Rapport WordPuzzle : ${levelsCreated} niveau(x) créé(s), ${levelsUnchanged} inchangé(s) | ${sentencesCreated} phrase(s) créée(s), ${sentencesUnchanged} inchangée(s), ${errors} erreur(s).`,
  );
}

seed()
  .catch((err) => {
    console.error('❌ Échec du seed WordPuzzle :', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
