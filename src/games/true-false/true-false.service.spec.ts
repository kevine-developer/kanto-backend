import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { TrueFalseService } from './true-false.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RedisService } from '../../redis/redis.service.js';
import {
  createPrismaMock,
  type PrismaMock,
} from '../../test-utils/mock-prisma.factory.js';

describe('TrueFalseService', () => {
  let service: TrueFalseService;
  let prismaMock: PrismaMock;
  let redisMock: Partial<RedisService>;

  beforeEach(async () => {
    prismaMock = createPrismaMock();
    redisMock = {
      get: jest.fn<(...args: any[]) => Promise<any>>().mockResolvedValue(null),
      set: jest.fn<(...args: any[]) => Promise<any>>().mockResolvedValue('OK'),
      del: jest.fn<(...args: any[]) => Promise<any>>().mockResolvedValue(1),
      delByPattern: jest
        .fn<(...args: any[]) => Promise<any>>()
        .mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TrueFalseService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: RedisService, useValue: redisMock },
      ],
    }).compile();

    service = module.get<TrueFalseService>(TrueFalseService);
  });

  // ─────────────────────────────────────────────────────────────────────────
  // getAvailableLevels
  // ─────────────────────────────────────────────────────────────────────────
  describe('Niveaux dynamiques de Vrai ou Faux (10 questions = 1 niveau)', () => {
    describe('getAvailableLevels', () => {
      it('0 question disponible => 0 niveau', async () => {
        (prismaMock.trueFalseQuestion.count as jest.Mock).mockResolvedValue(0);

        const result = await service.getAvailableLevels();

        expect(result.totalQuestions).toBe(0);
        expect(result.availableLevelCount).toBe(0);
        expect(result.levels).toHaveLength(0);
      });

      it('9 questions disponibles => 0 niveau disponible (seuil de 10 non atteint)', async () => {
        (prismaMock.trueFalseQuestion.count as jest.Mock).mockResolvedValue(9);

        const result = await service.getAvailableLevels();

        expect(result.totalQuestions).toBe(9);
        expect(result.availableLevelCount).toBe(0);
        expect(result.levels).toHaveLength(0);
      });

      it('10 questions disponibles => 1 niveau', async () => {
        (prismaMock.trueFalseQuestion.count as jest.Mock).mockResolvedValue(10);

        const result = await service.getAvailableLevels();

        expect(result.totalQuestions).toBe(10);
        expect(result.availableLevelCount).toBe(1);
        expect(result.levels).toHaveLength(1);
        expect(result.levels[0].levelNumber).toBe(1);
        expect(result.levels[0].questionCount).toBe(10);
      });

      it('20 questions disponibles => 2 niveaux', async () => {
        (prismaMock.trueFalseQuestion.count as jest.Mock).mockResolvedValue(20);

        const result = await service.getAvailableLevels();

        expect(result.totalQuestions).toBe(20);
        expect(result.availableLevelCount).toBe(2);
        expect(result.levels).toHaveLength(2);
        expect(result.levels[1].levelNumber).toBe(2);
      });

      it('25 questions disponibles => 2 niveaux (5 questions restantes ignorées pour les niveaux)', async () => {
        (prismaMock.trueFalseQuestion.count as jest.Mock).mockResolvedValue(25);

        const result = await service.getAvailableLevels();

        expect(result.totalQuestions).toBe(25);
        expect(result.availableLevelCount).toBe(2);
        expect(result.levels).toHaveLength(2);
      });

      it('filtre uniquement les questions avec status PUBLISHED', async () => {
        (prismaMock.trueFalseQuestion.count as jest.Mock).mockResolvedValue(10);

        await service.getAvailableLevels('HIST');

        expect(prismaMock.trueFalseQuestion.count).toHaveBeenCalledWith({
          where: {
            status: 'PUBLISHED',
            theme: 'HIST',
          },
        });
      });
    });

    describe('startSession avec levelNumber', () => {
      it('sélectionne exactement les 10 questions du niveau sans doublon (skip et take)', async () => {
        (prismaMock.trueFalseQuestion.count as jest.Mock).mockResolvedValue(30);
        const mockQuestions = Array.from({ length: 10 }, (_, i) => ({
          id: `tf_lvl2_${i + 1}`,
          questionMg: `Fanontaniana ${i + 1}`,
          questionFr: `Question ${i + 1}`,
          theme: 'HIST',
          difficulty: 'MEDIUM',
          image: null,
        }));
        (prismaMock.trueFalseQuestion.findMany as jest.Mock)
          .mockResolvedValueOnce(mockQuestions.map((q) => ({ id: q.id })))
          .mockResolvedValueOnce(mockQuestions);

        (prismaMock.trueFalseSession.create as jest.Mock).mockResolvedValue({
          id: 'tf_sess_2',
          userId: 'usr_1',
          totalQuestions: 10,
        });

        const result = await service.startSession(
          'usr_1',
          'HIST',
          'MEDIUM',
          10,
          2,
        );

        expect(prismaMock.trueFalseQuestion.findMany).toHaveBeenNthCalledWith(
          1,
          {
            where: { status: 'PUBLISHED', theme: 'HIST' },
            orderBy: { id: 'asc' },
            skip: 10, // (2 - 1) * 10
            take: 10,
            select: { id: true },
          },
        );
        expect(result.sessionId).toBe('tf_sess_2');
        expect(result.questions).toHaveLength(10);
      });

      it('jette NotFoundException si le niveau demandé dépasse les niveaux complets disponibles', async () => {
        (prismaMock.trueFalseQuestion.count as jest.Mock).mockResolvedValue(19); // 1 seul niveau complet

        await expect(
          service.startSession('usr_1', undefined, undefined, 10, 2),
        ).rejects.toThrow(NotFoundException);
      });
    });

    describe('Mix Kanto (ALL) — Répartition multi-thèmes et cohérence de difficulté', () => {
      const buildTfCorpus = () => {
        const themes = ['CULT', 'GEO', 'HIST', 'LITT', 'PROV', 'GEN'];
        const easy = themes.flatMap((theme) =>
          Array.from({ length: 5 }, (_, idx) => ({
            id: `tf_e_${theme}_${idx + 1}`,
            theme,
            difficulty: 'EASY',
            levelNumber: 1,
            questionMg: `MG ${theme} ${idx + 1}`,
            questionFr: `FR ${theme} ${idx + 1}`,
            image: null,
          })),
        ); // 30 EASY = 3 niveaux complets
        const hard = themes.flatMap((theme) =>
          Array.from({ length: 5 }, (_, idx) => ({
            id: `tf_h_${theme}_${idx + 1}`,
            theme,
            difficulty: 'HARD',
            levelNumber: 1,
            questionMg: `MG HARD ${theme} ${idx + 1}`,
            questionFr: `FR HARD ${theme} ${idx + 1}`,
            image: null,
          })),
        ); // 30 HARD = 3 niveaux complets
        return [...easy, ...hard];
      };

      it('mélange tous les thèmes du niveau 1 (EASY uniquement) sans aucune question HARD', async () => {
        const corpus = buildTfCorpus();
        (prismaMock.trueFalseQuestion.findMany as jest.Mock)
          .mockResolvedValueOnce(
            corpus.map(({ id, theme, difficulty, levelNumber }) => ({
              id,
              theme,
              difficulty,
              levelNumber,
            })),
          )
          .mockImplementationOnce(async ({ where }: any) => {
            const ids = new Set(where.id.in);
            return corpus.filter((q) => ids.has(q.id));
          });
        (prismaMock.trueFalseSession.create as jest.Mock).mockResolvedValue({
          id: 'tf_mix_1',
          totalQuestions: 10,
        });

        const res = await service.startSession('usr_1', 'ALL', 'EASY', 10, 1);

        expect(res.questions).toHaveLength(10);
        expect(res.questions.every((q) => q.difficulty === 'EASY')).toBe(true);
        const themesUsed = new Set(res.questions.map((q) => q.theme));
        expect(themesUsed.size).toBe(6);
      });

      it('place les niveaux HARD après EASY même si levelNumber=1 partout en base', async () => {
        const corpus = buildTfCorpus();
        (prismaMock.trueFalseQuestion.findMany as jest.Mock)
          .mockResolvedValueOnce(
            corpus.map(({ id, theme, difficulty, levelNumber }) => ({
              id,
              theme,
              difficulty,
              levelNumber,
            })),
          )
          .mockImplementationOnce(async ({ where }: any) => {
            const ids = new Set(where.id.in);
            return corpus.filter((q) => ids.has(q.id));
          });
        (prismaMock.trueFalseSession.create as jest.Mock).mockResolvedValue({
          id: 'tf_mix_4',
          totalQuestions: 10,
        });

        // Niveau 4 correspond à la première tranche HARD (niveaux 1..3 = EASY, 4..6 = HARD)
        const res = await service.startSession('usr_1', 'ALL', 'HARD', 10, 4);
        expect(res.questions).toHaveLength(10);
        expect(res.questions.every((q) => q.difficulty === 'HARD')).toBe(true);
        expect(new Set(res.questions.map((q) => q.theme)).size).toBe(6);
      });
    });
  });

  describe('finishSession (KANTO-SEC-001 : idempotence, awardVerifiedXp & PlayerChallenge)', () => {
    it('crédite les XP vérifiés, déclenche PlayerChallenge et bloque la double réclamation', async () => {
      const progressionMock = {
        awardVerifiedXp: jest.fn<any, any>().mockResolvedValue({
          awarded: true,
          xpAwarded: 135,
          totalXp: 135,
          level: 0,
          coins: 0,
          streakDays: 0,
        }),
      };
      const playerChallengeMock = {
        recordVerifiedProgress: jest.fn<any, any>().mockResolvedValue(undefined),
      };
      const wiredService = new TrueFalseService(
        prismaMock as any,
        redisMock as any,
        progressionMock as any,
        playerChallengeMock as any,
      );

      (prismaMock.trueFalseSession.findUnique as jest.Mock).mockResolvedValueOnce({
        id: 'tf_sess_1',
        userId: 'usr_1',
        theme: 'PROVERBS',
        difficulty: 'EASY',
        score: 9,
        totalQuestions: 10,
        streakMax: 5,
        isCompleted: false,
        xpEarned: 0,
      });
      (prismaMock.trueFalseSession.update as jest.Mock).mockResolvedValueOnce({
        id: 'tf_sess_1',
        userId: 'usr_1',
        score: 9,
        totalQuestions: 10,
        streakMax: 5,
        isCompleted: true,
        xpEarned: 135,
      });

      const first = await wiredService.finishSession('tf_sess_1', 42);
      expect(first.xpEarned).toBe(135);
      expect(progressionMock.awardVerifiedXp).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'usr_1',
          amount: 135,
          source: 'GAME_TRUE_FALSE:tf_sess_1',
          deduplicate: true,
        }),
      );
      expect(playerChallengeMock.recordVerifiedProgress).toHaveBeenCalledWith(
        'usr_1',
        expect.objectContaining({
          actionType: 'true_false_victory',
          eventId: 'true_false:tf_sess_1',
        }),
      );

      // Rejeu de la même session déjà terminée : aucun second crédit
      (prismaMock.trueFalseSession.findUnique as jest.Mock).mockResolvedValueOnce({
        id: 'tf_sess_1',
        userId: 'usr_1',
        score: 9,
        totalQuestions: 10,
        streakMax: 5,
        isCompleted: true,
        xpEarned: 135,
      });

      const replay = await wiredService.finishSession('tf_sess_1', 42);
      expect(replay.xpEarned).toBe(135);
      expect(progressionMock.awardVerifiedXp).toHaveBeenCalledTimes(1);
    });
  });
});
