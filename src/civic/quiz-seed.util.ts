import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DifficultyLevel,
  type PrismaClient,
} from '../../generated/prisma/client.js';

export const QUIZ_CORE_MOBILE_THEMES = [
  'geographie_regions',
  'histoire_royaumes',
  'coutumes_fady',
  'arts_musique_saveurs',
  'enigmes_sagesse',
  'citoyennete_fihavanana',
  'fitenim_paritra',
] as const;

export const PATRIMOINE_QUIZ_PACK_FILES = [
  'quiz-histoire-royaumes.data.json',
  'quiz-coutumes-fady.data.json',
  'quiz-arts-musique-saveurs.data.json',
  'quiz-enigmes-sagesse.data.json',
  'quiz-citoyennete-fihavanana.data.json',
  'quiz-fitenim-paritra.data.json',
] as const;

export interface QuizCorpusSeedStats {
  totalInFile: number;
  created: number;
  updated: number;
  unchanged: number;
  skipped: number;
  errors: number;
}

interface SyncQuizSeedOptions {
  seedDataDir?: string;
  onWarn?: (message: string) => void;
  onError?: (message: string, err: unknown) => void;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Localise `prisma/seed-data` quel que soit le contexte d'exécution
 * (src/, dist/src/, prisma/seeds/, ou racine backend).
 */
export function resolveQuizSeedDataDir(): string | null {
  const candidates = [
    path.resolve(process.cwd(), 'prisma/seed-data'),
    path.resolve(process.cwd(), '../prisma/seed-data'),
    path.resolve(__dirname, '../../prisma/seed-data'),
    path.resolve(__dirname, '../../../prisma/seed-data'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir)) {
      return dir;
    }
  }
  return null;
}

export function normalizeQuizDifficulty(
  raw?: string | null,
): DifficultyLevel {
  const upper = (raw ?? 'EASY').trim().toUpperCase();
  if (upper === 'HARD' || upper === 'DIFFICULT' || upper === 'EXPERT') {
    return DifficultyLevel.HARD;
  }
  if (upper === 'MEDIUM' || upper === 'INTERMEDIATE') {
    return DifficultyLevel.MEDIUM;
  }
  return DifficultyLevel.EASY;
}

interface NormalizedQuizSeedRecord {
  id?: string;
  category: string;
  prompt: string;
  promptMg?: string;
  choices: string[];
  answerIndex: number;
  explanation: string;
  explanationMg: string | null;
  difficulty: DifficultyLevel;
  tags: string[];
  imageUrl: string | null;
  imageAlt: string | null;
  sourceReference: string | null;
  sourceUrl: string | null;
  contentSourceType: string | null;
  contentSourceId: string | null;
  levelNumber: number;
  historicalPeriod: string | null;
}

function areStringArraysEqual(
  a?: readonly string[] | null,
  b?: readonly string[] | null,
): boolean {
  const arrA = a ?? [];
  const arrB = b ?? [];
  if (arrA.length !== arrB.length) return false;
  return arrA.every((val, idx) => val === arrB[idx]);
}

async function upsertSingleQuizRecord(
  prisma: PrismaClient,
  record: NormalizedQuizSeedRecord,
  stats: QuizCorpusSeedStats,
  onError?: (message: string, err: unknown) => void,
): Promise<void> {
  try {
    const existing = await prisma.civicQuizQuestion.findFirst({
      where: {
        OR: [
          ...(record.id ? [{ id: record.id }] : []),
          { prompt: { equals: record.prompt, mode: 'insensitive' as const } },
          ...(record.promptMg
            ? [
                {
                  prompt: {
                    equals: record.promptMg.trim(),
                    mode: 'insensitive' as const,
                  },
                },
              ]
            : []),
        ],
      },
    });

    const dataPayload = {
      category: record.category,
      prompt: record.prompt,
      choices: record.choices,
      answerIndex: record.answerIndex,
      explanation: record.explanation,
      explanationMg: record.explanationMg,
      difficulty: record.difficulty,
      tags: record.tags,
      imageUrl: record.imageUrl,
      imageAlt: record.imageAlt,
      sourceReference: record.sourceReference,
      sourceUrl: record.sourceUrl,
      contentSourceType: record.contentSourceType,
      contentSourceId: record.contentSourceId,
      levelNumber: record.levelNumber,
      historicalPeriod: record.historicalPeriod,
      status: 'PUBLISHED' as const,
    };

    if (existing) {
      const hasChanges =
        existing.category !== dataPayload.category ||
        existing.prompt !== dataPayload.prompt ||
        !areStringArraysEqual(existing.choices, dataPayload.choices) ||
        existing.answerIndex !== dataPayload.answerIndex ||
        existing.explanation !== dataPayload.explanation ||
        (existing.explanationMg ?? null) !== dataPayload.explanationMg ||
        existing.difficulty !== dataPayload.difficulty ||
        (existing.levelNumber ?? 1) !== dataPayload.levelNumber ||
        (existing.sourceReference ?? null) !== dataPayload.sourceReference ||
        (existing.sourceUrl ?? null) !== dataPayload.sourceUrl ||
        existing.status !== 'PUBLISHED';

      if (hasChanges) {
        await prisma.civicQuizQuestion.update({
          where: { id: existing.id },
          data: dataPayload,
        });
        stats.updated++;
      } else {
        stats.unchanged++;
      }
    } else {
      await prisma.civicQuizQuestion.create({
        data: {
          ...(record.id ? { id: record.id } : {}),
          ...dataPayload,
        },
      });
      stats.created++;
    }
  } catch (err) {
    stats.errors++;
    onError?.(
      `Erreur sur la question "${record.prompt.substring(0, 40)}..."`,
      err,
    );
  }
}

/**
 * Synchronise de manière strictement idempotente et non destructive l'ensemble
 * du corpus de quiz vérifiés (civique, géographie/nature, histoire, coutumes,
 * arts/musique/terroir, énigmes/sagesses et citoyenneté/monnaie).
 */
export async function syncQuizSeedCorpus(
  prisma: PrismaClient,
  options: SyncQuizSeedOptions = {},
): Promise<QuizCorpusSeedStats> {
  const stats: QuizCorpusSeedStats = {
    totalInFile: 0,
    created: 0,
    updated: 0,
    unchanged: 0,
    skipped: 0,
    errors: 0,
  };

  const seedDataDir = options.seedDataDir ?? resolveQuizSeedDataDir();
  if (!seedDataDir) {
    options.onWarn?.(
      'Répertoire prisma/seed-data introuvable, synchronisation quiz ignorée.',
    );
    return stats;
  }

  const processedPrompts = new Set<string>();

  // 1. Quiz vérifiés + packs patrimoniaux par thème et niveau + quiz civiques
  const standardArrayFiles = [
    { fileName: 'quiz-verified.data.json', defaultCategory: 'culture_generale' },
    ...PATRIMOINE_QUIZ_PACK_FILES.map((fileName) => ({
      fileName,
      defaultCategory: 'culture_generale',
    })),
    { fileName: 'civic-quiz.data.json', defaultCategory: 'droits_devoirs_vote' },
  ];

  for (const { fileName, defaultCategory } of standardArrayFiles) {
    const filePath = path.join(seedDataDir, fileName);
    if (!fs.existsSync(filePath)) continue;

    try {
      const rawItems = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as Record<
        string,
        any
      >[];
      if (!Array.isArray(rawItems)) continue;
      stats.totalInFile += rawItems.length;

      for (const q of rawItems) {
        const promptFr = (q.promptFr || q.prompt)?.trim() as string | undefined;
        const promptMg = q.promptMg?.trim() as string | undefined;
        const mainPrompt = promptFr || promptMg;
        if (!mainPrompt) {
          stats.skipped++;
          continue;
        }

        const normKey = mainPrompt.toLowerCase();
        if (processedPrompts.has(normKey)) {
          stats.skipped++;
          continue;
        }
        processedPrompts.add(normKey);

        const choices: string[] = Array.isArray(q.optionsFr)
          ? q.optionsFr
          : Array.isArray(q.choices)
            ? q.choices
            : [];
        if (choices.length < 2) {
          stats.skipped++;
          continue;
        }

        const answerIndex =
          typeof q.correctAnswerIndex === 'number'
            ? q.correctAnswerIndex
            : typeof q.answerIndex === 'number'
              ? q.answerIndex
              : 0;

        const tags = Array.isArray(q.tags)
          ? q.tags.filter((t: unknown): t is string => typeof t === 'string' && t.length > 0)
          : [q.category, q.contentSourceType].filter(
              (t): t is string => Boolean(t),
            );

        await upsertSingleQuizRecord(
          prisma,
          {
            id: typeof q.id === 'string' ? q.id : undefined,
            category: q.category || defaultCategory,
            prompt: mainPrompt,
            promptMg,
            choices,
            answerIndex,
            explanation: q.explanation || '',
            explanationMg: q.explanationMg || promptMg || null,
            difficulty: normalizeQuizDifficulty(q.difficulty),
            tags,
            imageUrl: q.imageUrl || null,
            imageAlt: q.imageAlt || null,
            sourceReference: q.sourceReference || null,
            sourceUrl: q.sourceUrl || null,
            contentSourceType: q.contentSourceType || null,
            contentSourceId: q.contentSourceId || null,
            levelNumber: typeof q.levelNumber === 'number' ? q.levelNumber : 1,
            historicalPeriod: q.historicalPeriod || null,
          },
          stats,
          options.onError,
        );
      }
    } catch (err) {
      stats.errors++;
      options.onError?.(`Erreur de lecture de ${fileName}`, err);
    }
  }

  // 2. Quiz Géographie & Trésors Naturels (50 questions sur 5 niveaux)
  const geoPath = path.join(
    seedDataDir,
    'madagascar-geography-nature-quizzes.json',
  );
  const sourcesPath = path.join(seedDataDir, 'sources-references.json');
  if (fs.existsSync(geoPath)) {
    try {
      const geoPayload = JSON.parse(fs.readFileSync(geoPath, 'utf-8')) as {
        questions?: Record<string, any>[];
      };
      const rawGeoQuestions = Array.isArray(geoPayload.questions)
        ? geoPayload.questions
        : [];

      const sourcesMap = new Map<string, Record<string, any>>();
      if (fs.existsSync(sourcesPath)) {
        try {
          const sourcesPayload = JSON.parse(
            fs.readFileSync(sourcesPath, 'utf-8'),
          ) as { sources?: Record<string, any>[] };
          for (const s of sourcesPayload.sources ?? []) {
            if (s?.id) sourcesMap.set(s.id, s);
          }
        } catch (srcErr) {
          options.onWarn?.(
            `Impossible de lire sources-references.json : ${String(srcErr)}`,
          );
        }
      }

      stats.totalInFile += rawGeoQuestions.length;

      for (const q of rawGeoQuestions) {
        const prompt = (q.question || q.prompt)?.trim() as string | undefined;
        if (!prompt) {
          stats.skipped++;
          continue;
        }

        const normKey = prompt.toLowerCase();
        if (processedPrompts.has(normKey)) {
          stats.skipped++;
          continue;
        }
        processedPrompts.add(normKey);

        const choices: string[] = q.options
          ? [q.options.A, q.options.B, q.options.C, q.options.D]
          : Array.isArray(q.choices)
            ? q.choices
            : [];
        if (choices.length < 2) {
          stats.skipped++;
          continue;
        }

        let answerIndex = 0;
        if (typeof q.answerIndex === 'number') {
          answerIndex = q.answerIndex;
        } else if (q.correctOption) {
          const mapOpt: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };
          answerIndex = mapOpt[q.correctOption] ?? 0;
        }

        const source = q.sourceId ? sourcesMap.get(q.sourceId) : null;
        const sourceRef = source
          ? `${source.organization} — ${source.title}`
          : q.sourceId || null;

        const explanationText = q.explanations?.correct
          ? `${q.explanations.correct}${q.hint ? `\n\nIndice : ${q.hint}` : ''}`
          : q.explanation || '';

        await upsertSingleQuizRecord(
          prisma,
          {
            id: typeof q.id === 'string' ? q.id : undefined,
            category: 'geographie_regions',
            prompt,
            choices,
            answerIndex,
            explanation: explanationText,
            explanationMg: q.hint ? `Toro-lalana: ${q.hint}` : null,
            difficulty: normalizeQuizDifficulty(q.difficulty),
            tags: [
              'geographie_regions',
              q.category,
              q.theme,
              q.sourceId,
              q.levelId,
            ].filter((t): t is string => Boolean(t)),
            imageUrl: q.imageUrl || null,
            imageAlt: q.imageAlt || null,
            sourceReference: sourceRef,
            sourceUrl: source?.url || null,
            contentSourceType: 'GEOGRAPHY_NATURE',
            contentSourceId: q.sourceId || null,
            levelNumber: typeof q.levelNumber === 'number' ? q.levelNumber : 1,
            historicalPeriod: null,
          },
          stats,
          options.onError,
        );
      }
    } catch (err) {
      stats.errors++;
      options.onError?.(
        'Erreur de lecture de madagascar-geography-nature-quizzes.json',
        err,
      );
    }
  }

  return stats;
}
