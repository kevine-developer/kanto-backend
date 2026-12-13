import * as fs from 'node:fs';
import * as path from 'node:path';
import { PrismaClient } from '../../generated/prisma/client.js';
import { SeedCategoryStats, RawQuizQuestion } from './types.js';
import { validateQuizBatch } from './validator.js';
import { syncQuizSeedCorpus } from '../../src/civic/quiz-seed.util.js';

export async function seedQuiz(
  prisma: PrismaClient,
  seedDataDir: string,
): Promise<SeedCategoryStats> {
  const verifiedPath = path.join(seedDataDir, 'quiz-verified.data.json');
  if (fs.existsSync(verifiedPath)) {
    try {
      const rawVerified: RawQuizQuestion[] = JSON.parse(
        fs.readFileSync(verifiedPath, 'utf-8'),
      );
      const validation = validateQuizBatch(rawVerified);
      if (!validation.isValid) {
        console.warn(
          `⚠️ [Seed Quiz] ${validation.issues.length} anomalie(s) dans quiz-verified.data.json.`,
        );
      }
    } catch (err) {
      console.warn('⚠️ [Seed Quiz] Validation quiz-verified ignorée :', err);
    }
  }

  const synced = await syncQuizSeedCorpus(prisma, {
    seedDataDir,
    onWarn: (msg) => console.warn(`⚠️ [Seed Quiz] ${msg}`),
    onError: (msg, err) => console.error(`⚠️ [Seed Quiz] ${msg} :`, err),
  });

  return {
    category: 'Quiz (Civique, Géographie & Patrimoine)',
    ...synced,
  };
}
