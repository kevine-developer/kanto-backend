import { jest } from '@jest/globals';
import { Test, TestingModule } from '@nestjs/testing';
import { DailyChallengeService } from './daily-challenge.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RedisService } from '../../redis/redis.service.js';
import { DailyChallengeType } from './dto/daily-challenge.dto.js';
import {
  getEndOfLocalDay,
  getLocalDateKey,
} from '../challenges/challenge-time.util.js';
import {
  createPrismaMock,
  type PrismaMock,
} from '../../test-utils/mock-prisma.factory.js';

describe('DailyChallengeService', () => {
  let service: DailyChallengeService;
  let prismaMock: PrismaMock;
  let redisMock: Partial<RedisService>;
  const redisStore: Record<string, any> = {};

  beforeEach(async () => {
    prismaMock = createPrismaMock();
    for (const key of Object.keys(redisStore)) {
      delete redisStore[key];
    }

    redisMock = {
      get: jest.fn().mockImplementation((key: string) => {
        return Promise.resolve(redisStore[key] || null);
      }),
      set: jest.fn().mockImplementation((key: string, value: any) => {
        redisStore[key] = value;
        return Promise.resolve('OK');
      }),
      del: jest.fn().mockImplementation((key: string) => {
        delete redisStore[key];
        return Promise.resolve(1);
      }),
      delByPattern: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DailyChallengeService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: RedisService, useValue: redisMock },
      ],
    }).compile();

    service = module.get<DailyChallengeService>(DailyChallengeService);
  });

  describe('Rotation dynamique multi-modes', () => {
    beforeEach(() => {
      // Configurer des questions disponibles pour tous les 3 modes
      (prismaMock.civicQuizQuestion.count as jest.Mock).mockResolvedValue(30);
      (prismaMock.trueFalseQuestion.count as jest.Mock).mockResolvedValue(40);
      (prismaMock.riddleQuestion.count as jest.Mock).mockResolvedValue(50);
    });

    it('devrait alterner entre les modes de jeux sur 3 jours consécutifs sans répétition', async () => {
      // Configuration des retours findFirst pour chaque mode
      (prismaMock.civicQuizQuestion.findFirst as jest.Mock).mockResolvedValue({
        id: 'q_quiz_1',
        prompt: 'Question de Quiz',
        choices: ['Antananarivo', 'Toamasina', 'Majunga', 'Fianarantsoa'],
        answerIndex: 0,
        explanation: 'Capitale',
      });

      (prismaMock.trueFalseQuestion.findFirst as jest.Mock).mockResolvedValue({
        id: 'q_tf_1',
        questionMg: 'Misy lapa ve ao Antananarivo ?',
        questionFr: 'Y a-t-il un palais à Antananarivo ?',
        isTrue: true,
        explanationMg: "Eny, ny Rovan'i Manjakamiadana.",
      });

      (prismaMock.riddleQuestion.findFirst as jest.Mock).mockResolvedValue({
        id: 'q_riddle_1',
        riddleMg: 'Ilay kely miankanjo vy.',
        riddleFr: 'Le tout petit qui porte une armure de fer.',
        options: ['Fanjaitra', 'Voanjo', 'Sokatra', 'Vilany'],
        correctAnswer: 'Fanjaitra',
        explanation: 'Ny fanjaitra dia vy fanjairana.',
        clue: 'Fanjairana...',
      });

      const day1 = await service.getDailyChallenge('2026-10-01');
      const day2 = await service.getDailyChallenge('2026-10-02');
      const day3 = await service.getDailyChallenge('2026-10-03');

      // 3 jours consécutifs = 3 modes distincts
      expect(day1.type).not.toBe(day2.type);
      expect(day2.type).not.toBe(day3.type);

      const allThreeModes = new Set([day1.type, day2.type, day3.type]);
      expect(allThreeModes.has(DailyChallengeType.QUIZ)).toBe(true);
      expect(allThreeModes.has(DailyChallengeType.TRUE_FALSE)).toBe(true);
      expect(allThreeModes.has(DailyChallengeType.RIDDLE)).toBe(true);
    });

    it('devrait basculer automatiquement vers un autre mode si le mode du jour a 0 question', async () => {
      // Quiz = 0, TF = 20, Riddle = 20
      (prismaMock.civicQuizQuestion.count as jest.Mock).mockResolvedValue(0);
      (prismaMock.trueFalseQuestion.count as jest.Mock).mockResolvedValue(20);
      (prismaMock.riddleQuestion.count as jest.Mock).mockResolvedValue(20);

      (prismaMock.trueFalseQuestion.findFirst as jest.Mock).mockResolvedValue({
        id: 'q_tf_fallback',
        questionMg: 'Marina ve ?',
        isTrue: true,
      });

      // Trouver un jour où le mode calculé serait QUIZ
      let quizDay = '2026-01-01';
      for (let d = 1; d <= 3; d++) {
        const testDate = `2026-01-0${d}`;
        const dayOfYear =
          Math.floor(
            (new Date(testDate).getTime() - new Date('2026-01-01').getTime()) /
              86400000,
          ) + 1;
        if (dayOfYear % 3 === 0) {
          quizDay = testDate;
          break;
        }
      }

      const challenge = await service.getDailyChallenge(quizDay);
      // Ne doit jamais renvoyer QUIZ car count = 0
      expect(challenge.type).not.toBe(DailyChallengeType.QUIZ);
    });
  });

  describe('Validation des réponses et attribution XP sécurisée (PostgreSQL)', () => {
    const getTodayKey = () =>
      service.getTodayDateString(new Date(), 'Indian/Antananarivo');

    it('devrait attribuer 15 XP exactement une fois et bloquer la double récompense', async () => {
      const todayKey = getTodayKey();
      const baseRecord = {
        id: 'udc_1',
        userId: 'usr_test',
        dateKey: todayKey,
        timezone: 'Indian/Antananarivo',
        challengeType: DailyChallengeType.TRUE_FALSE,
        questionId: 'q_tf_123',
        titleFr: 'Défi du jour • Vrai ou Faux',
        titleMg: 'Fanamby anio • Marina sa Diso',
        badgeLabelFr: 'VRAI OU FAUX • +15 XP',
        badgeLabelMg: 'MARINA SA DISO • +15 XP',
        promptFr: 'Question FR',
        promptMg: 'Question MG',
        options: ['Marina', 'Diso'],
        correctAnswer: 'Marina',
        correctAnswerIndex: null,
        explanationFr: 'Explication FR',
        explanationMg: 'Explication MG',
        clue: null,
        coverImage: null,
        status: 'AVAILABLE',
        attemptsCount: 0,
        maxAttempts: 3,
        userAnswer: null,
        isCorrect: null,
        xpReward: 15,
        xpAwarded: 0,
        createdAt: new Date(),
        expiresAt: new Date(Date.now() + 86400000),
        completedAt: null,
      };

      (prismaMock.userDailyChallenge.updateMany as jest.Mock)
        .mockResolvedValueOnce({ count: 0 }) // expireOutdated
        .mockResolvedValueOnce({ count: 1 }) // atomic answer update
        .mockResolvedValueOnce({ count: 0 }); // second call expireOutdated
      (prismaMock.userDailyChallenge.findUnique as jest.Mock)
        .mockResolvedValueOnce(baseRecord)
        .mockResolvedValueOnce(baseRecord)
        .mockResolvedValueOnce({
          ...baseRecord,
          status: 'COMPLETED',
          isCorrect: true,
          xpAwarded: 15,
          attemptsCount: 1,
          completedAt: new Date(),
        })
        .mockResolvedValueOnce({
          ...baseRecord,
          status: 'COMPLETED',
          isCorrect: true,
          xpAwarded: 15,
          attemptsCount: 1,
          completedAt: new Date(),
        });

      (prismaMock.userDailyChallenge.update as jest.Mock).mockResolvedValue({
        ...baseRecord,
        status: 'COMPLETED',
      });
      (prismaMock.userProgress.findUnique as jest.Mock).mockResolvedValue({
        userId: 'usr_test',
        totalXp: 0,
        level: 0,
        coins: 0,
        streakDays: 0,
      });
      (prismaMock.userProgress.upsert as jest.Mock).mockResolvedValue({
        userId: 'usr_test',
        totalXp: 15,
        level: 0,
        coins: 0,
        streakDays: 0,
      });
      (prismaMock.xpTransaction.create as jest.Mock).mockResolvedValue({});
      (prismaMock.user.findUnique as jest.Mock).mockResolvedValue({
        name: 'Test',
        image: null,
      });

      const result1 = await service.submitAnswer('usr_test', {
        questionId: 'q_tf_123',
        userAnswer: 'Marina',
        date: todayKey,
      });

      expect(result1.isCorrect).toBe(true);
      expect(result1.xpAwarded).toBe(15);
      expect(result1.status).toBe('COMPLETED');
      expect(prismaMock.userProgress.upsert).toHaveBeenCalledTimes(1);

      const result2 = await service.submitAnswer('usr_test', {
        questionId: 'q_tf_123',
        userAnswer: 'Marina',
        date: todayKey,
      });

      expect(result2.isCorrect).toBe(true);
      expect(result2.xpAwarded).toBe(0);
      expect(prismaMock.userProgress.upsert).toHaveBeenCalledTimes(1);
    });
  });

  describe('Non-répétition, concurrence, fuseaux horaires et historique', () => {
    it('devrait exclure les questions déjà attribuées à l’utilisateur', async () => {
      (prismaMock.userDailyChallenge.updateMany as jest.Mock).mockResolvedValue({
        count: 0,
      });
      (prismaMock.userDailyChallenge.findUnique as jest.Mock).mockResolvedValue(
        null,
      );
      (prismaMock.userDailyChallenge.findMany as jest.Mock).mockResolvedValue([
        { challengeType: DailyChallengeType.QUIZ, questionId: 'q_old_1' },
        { challengeType: DailyChallengeType.TRUE_FALSE, questionId: 'tf_old_1' },
      ]);

      (prismaMock.civicQuizQuestion.count as jest.Mock).mockResolvedValue(1);
      (prismaMock.civicQuizQuestion.findFirst as jest.Mock).mockResolvedValue({
        id: 'q_new_2',
        prompt: 'Nouvelle question',
        choices: ['A', 'B', 'C', 'D'],
        answerIndex: 1,
        explanation: 'Explication',
      });
      (prismaMock.trueFalseQuestion.count as jest.Mock).mockResolvedValue(1);
      (prismaMock.trueFalseQuestion.findFirst as jest.Mock).mockResolvedValue({
        id: 'tf_new_2',
        questionMg: 'Fanontaniana vaovao',
        questionFr: 'Nouvelle question VF',
        isTrue: true,
        explanationMg: 'Fanazavana',
      });
      (prismaMock.riddleQuestion.count as jest.Mock).mockResolvedValue(1);
      (prismaMock.riddleQuestion.findFirst as jest.Mock).mockResolvedValue({
        id: 'riddle_new_2',
        riddleMg: 'Ankamantatra vaovao',
        riddleFr: 'Nouvelle devinette',
        options: ['X', 'Y', 'Z', 'W'],
        correctAnswer: 'X',
        explanation: 'Explication',
        clue: 'Indice',
      });

      (prismaMock.userDailyChallenge.create as jest.Mock).mockImplementation(
        ({ data }: { data: any }) =>
          Promise.resolve({
            id: 'udc_new',
            createdAt: new Date(),
            completedAt: null,
            userAnswer: null,
            isCorrect: null,
            ...data,
          }),
      );

      const todayKey = service.getTodayDateString(
        new Date(),
        'Indian/Antananarivo',
      );
      const res = await service.getDailyChallenge(
        todayKey,
        'usr_1',
        'Indian/Antananarivo',
      );

      expect(res.exhausted).toBe(false);
      expect(['q_new_2', 'tf_new_2', 'riddle_new_2']).toContain(res.id);
    });

    it('devrait retourner exhausted=true si toutes les questions ont déjà été attribuées', async () => {
      (prismaMock.userDailyChallenge.updateMany as jest.Mock).mockResolvedValue({
        count: 0,
      });
      (prismaMock.userDailyChallenge.findUnique as jest.Mock).mockResolvedValue(
        null,
      );
      (prismaMock.userDailyChallenge.findMany as jest.Mock).mockResolvedValue([
        { challengeType: DailyChallengeType.QUIZ, questionId: 'q_1' },
      ]);
      (prismaMock.civicQuizQuestion.count as jest.Mock).mockResolvedValue(0);
      (prismaMock.trueFalseQuestion.count as jest.Mock).mockResolvedValue(0);
      (prismaMock.riddleQuestion.count as jest.Mock).mockResolvedValue(0);

      const todayKey = service.getTodayDateString(
        new Date(),
        'Indian/Antananarivo',
      );
      const res = await service.getDailyChallenge(
        todayKey,
        'usr_1',
        'Indian/Antananarivo',
      );

      expect(res.exhausted).toBe(true);
      expect(res.options).toEqual([]);
      expect(prismaMock.userDailyChallenge.create).not.toHaveBeenCalled();
    });

    it('devrait gérer les attributions simultanées (P2002) sans erreur', async () => {
      const existingRow = {
        id: 'udc_winner',
        dateKey: '2026-12-09',
        challengeType: DailyChallengeType.QUIZ,
        questionId: 'q_1',
        titleFr: 'Défi du jour • Quiz Culturel',
        titleMg: 'Fanamby anio • Quiz Kolontsaina',
        badgeLabelFr: 'QUIZ DU JOUR • +15 XP',
        badgeLabelMg: 'QUIZ ANIO • +15 XP',
        promptFr: 'Prompt',
        promptMg: 'Prompt',
        options: ['A', 'B', 'C', 'D'],
        clue: null,
        coverImage: null,
        status: 'AVAILABLE',
        attemptsCount: 0,
        maxAttempts: 3,
        userAnswer: null,
        isCorrect: null,
        xpReward: 15,
        xpAwarded: 0,
        explanationFr: 'Exp',
        explanationMg: 'Exp',
        expiresAt: new Date(Date.now() + 86400000),
        completedAt: null,
      };

      (prismaMock.userDailyChallenge.updateMany as jest.Mock).mockResolvedValue({
        count: 0,
      });
      (prismaMock.userDailyChallenge.findUnique as jest.Mock)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(existingRow);
      (prismaMock.userDailyChallenge.findMany as jest.Mock).mockResolvedValue(
        [],
      );
      (prismaMock.civicQuizQuestion.count as jest.Mock).mockResolvedValue(1);
      (prismaMock.civicQuizQuestion.findFirst as jest.Mock).mockResolvedValue({
        id: 'q_1',
        prompt: 'Prompt',
        choices: ['A', 'B', 'C', 'D'],
        answerIndex: 0,
        explanation: 'Exp',
      });
      (prismaMock.trueFalseQuestion.count as jest.Mock).mockResolvedValue(1);
      (prismaMock.trueFalseQuestion.findFirst as jest.Mock).mockResolvedValue({
        id: 'tf_1',
        questionMg: 'Q',
        questionFr: 'Q',
        isTrue: true,
        explanationMg: 'E',
      });
      (prismaMock.riddleQuestion.count as jest.Mock).mockResolvedValue(1);
      (prismaMock.riddleQuestion.findFirst as jest.Mock).mockResolvedValue({
        id: 'r_1',
        riddleMg: 'R',
        riddleFr: 'R',
        options: ['A', 'B', 'C', 'D'],
        correctAnswer: 'A',
        explanation: 'E',
      });
      (prismaMock.userDailyChallenge.create as jest.Mock).mockRejectedValue({
        code: 'P2002',
      });

      const todayKey = service.getTodayDateString(
        new Date(),
        'Indian/Antananarivo',
      );
      const res = await service.getDailyChallenge(todayKey, 'usr_1');
      expect(res.assignmentId).toBe('udc_winner');
    });

    it('devrait retourner l’historique paginé et conserver les statuts', async () => {
      (prismaMock.userDailyChallenge.updateMany as jest.Mock).mockResolvedValue({
        count: 0,
      });
      (prismaMock.userDailyChallenge.findMany as jest.Mock).mockResolvedValue([
        {
          id: 'h_2',
          dateKey: '2026-12-09',
          challengeType: DailyChallengeType.QUIZ,
          questionId: 'q_2',
          titleFr: 'Quiz',
          titleMg: 'Quiz',
          promptFr: 'P2',
          promptMg: 'P2',
          status: 'COMPLETED',
          attemptsCount: 1,
          maxAttempts: 3,
          userAnswer: 'A',
          isCorrect: true,
          xpReward: 15,
          xpAwarded: 15,
          createdAt: new Date(),
          expiresAt: new Date(),
          completedAt: new Date(),
        },
      ]);
      (prismaMock.userDailyChallenge.count as jest.Mock).mockResolvedValue(5);

      const history = await service.getHistory('usr_1', 1, 1);
      expect(history.items).toHaveLength(1);
      expect(history.total).toBe(5);
      expect(history.hasMore).toBe(true);
    });

    it('devrait calculer correctement la date locale selon le fuseau horaire', () => {
      const utcInstant = new Date('2026-12-09T22:30:00.000Z');
      expect(getLocalDateKey(utcInstant, 'Indian/Antananarivo')).toBe(
        '2026-12-10',
      );
      expect(getLocalDateKey(utcInstant, 'Europe/Paris')).toBe('2026-12-09');

      const endOfDay = getEndOfLocalDay('2026-12-10', 'Indian/Antananarivo');
      expect(endOfDay.toISOString()).toBe('2026-12-10T20:59:59.999Z');
    });

    it('devrait rejeter une date future ou ancienne pour un utilisateur connecté', async () => {
      await expect(
        service.getDailyChallenge('2099-01-01', 'usr_1', 'Indian/Antananarivo'),
      ).rejects.toThrow();

      await expect(
        service.submitAnswer(
          'usr_1',
          { questionId: 'q_1', userAnswer: 'Marina', date: '2020-01-01' },
          'Indian/Antananarivo',
        ),
      ).rejects.toThrow();
    });

    it('ne devrait pas valider une réponse triviale d’une lettre sur une devinette', () => {
      const isMatch = (service as any).isAnswerMatch(
        DailyChallengeType.RIDDLE,
        'a',
        'Fanjaitra',
      );
      expect(isMatch).toBe(false);

      const exactMatch = (service as any).isAnswerMatch(
        DailyChallengeType.RIDDLE,
        'Ny fanjaitra',
        'Fanjaitra',
      );
      expect(exactMatch).toBe(true);
    });
  });
});
