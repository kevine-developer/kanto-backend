import { jest } from '@jest/globals';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ProgressionService } from './progression.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import { BadgesService } from '../badges/badges.service.js';
import { PlayerChallengeService } from '../games/player-challenge/player-challenge.service.js';
import {
  createPrismaMock,
  type PrismaMock,
} from '../test-utils/mock-prisma.factory.js';
import { createAvailableRedisMock } from '../test-utils/mock-redis.factory.js';
import { buildUserProgress } from '../test-utils/builders/user.builder.js';

// ─────────────────────────────────────────────────────────────────────────────
// Helper: crée un mock de transaction Prisma qui exécute le callback avec
// un mock Prisma frais pour simuler les transactions réelles.
// ─────────────────────────────────────────────────────────────────────────────
function makeTransactionalPrismaMock(): PrismaMock {
  const mock = createPrismaMock();
  // $transaction exécute le callback avec le même mock (comportement synchrone simulé)
  mock.$transaction.mockImplementation(async (fn: (tx: any) => Promise<any>) =>
    fn(mock),
  );
  return mock;
}

describe('ProgressionService', () => {
  let service: ProgressionService;
  let prismaMock: PrismaMock;
  let redisMock: ReturnType<typeof createAvailableRedisMock>;
  let badgesServiceMock: { checkAndUnlockBadges: jest.Mock<any, any> };
  let playerChallengeServiceMock: {
    recordVerifiedProgress: jest.Mock<any, any>;
  };

  beforeEach(async () => {
    prismaMock = makeTransactionalPrismaMock();
    redisMock = createAvailableRedisMock();
    badgesServiceMock = {
      checkAndUnlockBadges: jest.fn<any, any>().mockResolvedValue({
        newlyUnlockedBadges: [],
        totalBadgesCount: 0,
      }),
    };
    playerChallengeServiceMock = {
      recordVerifiedProgress: jest.fn<any, any>().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProgressionService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: RedisService, useValue: redisMock },
        { provide: BadgesService, useValue: badgesServiceMock },
        {
          provide: PlayerChallengeService,
          useValue: playerChallengeServiceMock,
        },
      ],
    }).compile();

    service = module.get<ProgressionService>(ProgressionService);
  });

  // ─────────────────────────────────────────────────────────────────────────
  // calculateLevel (méthode privée — testée via recordDailyLogin)
  // ─────────────────────────────────────────────────────────────────────────

  describe('calculateLevel (via seuils XP)', () => {
    // Accès à la méthode privée via cast any pour les tests de seuils
    const getLevel = (xp: number) => (service as any).calculateLevel(xp);

    it('should return level 0 for XP = 0', () => expect(getLevel(0)).toBe(0));
    it('should return level 0 for XP = 199', () =>
      expect(getLevel(199)).toBe(0));
    it('should return level 1 for XP = 200', () =>
      expect(getLevel(200)).toBe(1));
    it('should return level 1 for XP = 499', () =>
      expect(getLevel(499)).toBe(1));
    it('should return level 2 for XP = 500', () =>
      expect(getLevel(500)).toBe(2));
    it('should return level 3 for XP = 1000', () =>
      expect(getLevel(1000)).toBe(3));
    it('should return level 4 for XP = 1800', () =>
      expect(getLevel(1800)).toBe(4));
    it('should return level 5 for XP = 3000', () =>
      expect(getLevel(3000)).toBe(5));
    it('should return level 6 for XP = 4800', () =>
      expect(getLevel(4800)).toBe(6));
    it('should return level 7 for XP = 7400', () =>
      expect(getLevel(7400)).toBe(7));
    it('should return level 8 for XP = 11000', () =>
      expect(getLevel(11000)).toBe(8));
    it('should return level 9 for XP = 16000', () =>
      expect(getLevel(16000)).toBe(9));
    it('should return level 10 for XP = 23000', () =>
      expect(getLevel(23000)).toBe(10));
    it('should return level 11 for XP = 32000', () =>
      expect(getLevel(32000)).toBe(11));
    it('should return level 12 for XP = 43000', () =>
      expect(getLevel(43000)).toBe(12));

    it('should return level 0 for negative XP (guard)', () => {
      expect(getLevel(-100)).toBe(0);
    });

    it('should return level 0 for undefined/null XP (guard)', () => {
      expect(getLevel(null as any)).toBe(0);
      expect(getLevel(undefined as any)).toBe(0);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // calculateLevelUpCoins
  // ─────────────────────────────────────────────────────────────────────────

  describe('calculateLevelUpCoins', () => {
    const getCoins = (level: number) =>
      (service as any).calculateLevelUpCoins(level);

    it('should return 0 coins for level 0', () => {
      expect(getCoins(0)).toBe(0);
    });

    it('should return 1 coin for level 1', () => {
      expect(getCoins(1)).toBe(1);
    });

    it('should return 2 coins for level 2', () => {
      expect(getCoins(2)).toBe(2);
    });

    it('should return 6 coins for level 10', () => {
      expect(getCoins(10)).toBe(6);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // recordDailyLogin
  // ─────────────────────────────────────────────────────────────────────────

  describe('recordDailyLogin', () => {
    const userId = 'user-daily-1';

    it('should return streakStatus="started" and streakDays=1 for first login', async () => {
      prismaMock.userProgress.findUnique.mockResolvedValue(null); // Pas de progression
      prismaMock.userProgress.create.mockResolvedValue(
        buildUserProgress(userId, {
          streakDays: 1,
          totalXp: 5,
          level: 1,
          coins: 0,
        }),
      );
      prismaMock.xpTransaction.create.mockResolvedValue({});
      prismaMock.user.findUnique.mockResolvedValue({
        name: 'Test',
        image: null,
      });

      const result = await service.recordDailyLogin(userId);

      expect(result.streakStatus).toBe('started');
      expect(result.progress.streakDays).toBe(1);
      expect(result.xpBonus).toBeGreaterThan(0);
    });

    it('should return streakStatus="already_recorded" when called twice in same day', async () => {
      const today = new Date();
      today.setUTCHours(0, 0, 0, 0);

      prismaMock.userProgress.findUnique.mockResolvedValue(
        buildUserProgress(userId, {
          streakDays: 3,
          totalXp: 50,
          level: 2,
          coins: 25,
          lastLoginDate: today,
        }),
      );

      const result = await service.recordDailyLogin(userId);

      expect(result.streakStatus).toBe('already_recorded');
      expect(result.xpBonus).toBe(0);
    });

    it('should return streakStatus="continued" and increment streak when logging in the next day', async () => {
      const yesterday = new Date();
      yesterday.setUTCDate(yesterday.getUTCDate() - 1);
      yesterday.setUTCHours(0, 0, 0, 0);

      prismaMock.userProgress.findUnique
        .mockResolvedValueOnce(
          buildUserProgress(userId, {
            streakDays: 2,
            totalXp: 30,
            level: 1,
            coins: 0,
            lastLoginDate: yesterday,
          }),
        )
        .mockResolvedValueOnce(
          buildUserProgress(userId, {
            streakDays: 3,
            totalXp: 45,
            level: 0,
            coins: 0,
          }),
        );
      prismaMock.userProgress.updateMany.mockResolvedValue({ count: 1 });
      prismaMock.userProgress.update.mockResolvedValue(
        buildUserProgress(userId, {
          streakDays: 3,
          totalXp: 45,
          level: 0,
          coins: 0,
        }),
      );
      prismaMock.xpTransaction.create.mockResolvedValue({});
      prismaMock.user.findUnique.mockResolvedValue({
        name: 'Test',
        image: null,
      });

      const result = await service.recordDailyLogin(userId);

      expect(result.streakStatus).toBe('continued');
      expect(result.progress.streakDays).toBe(3);
    });

    it('should reset streak to 1 when gap is more than 1 day', async () => {
      // Dernière connexion il y a 3 jours
      const threeDaysAgo = new Date();
      threeDaysAgo.setUTCDate(threeDaysAgo.getUTCDate() - 3);
      threeDaysAgo.setUTCHours(0, 0, 0, 0);

      prismaMock.userProgress.findUnique
        .mockResolvedValueOnce(
          buildUserProgress(userId, {
            streakDays: 5,
            totalXp: 100,
            level: 3,
            coins: 75,
            lastLoginDate: threeDaysAgo,
          }),
        )
        .mockResolvedValueOnce(
          buildUserProgress(userId, {
            streakDays: 1,
            totalXp: 105,
            level: 0,
            coins: 75,
          }),
        );
      prismaMock.userProgress.updateMany.mockResolvedValue({ count: 1 });
      prismaMock.userProgress.update.mockResolvedValue(
        buildUserProgress(userId, {
          streakDays: 1,
          totalXp: 105,
          level: 3,
          coins: 75,
        }),
      );
      prismaMock.xpTransaction.create.mockResolvedValue({});
      prismaMock.user.findUnique.mockResolvedValue({
        name: 'Test',
        image: null,
      });

      const result = await service.recordDailyLogin(userId);

      expect(result.streakStatus).toBe('started');
      expect(result.progress.streakDays).toBe(1);
    });

    it('should cap streak XP bonus at 7 days (max 35 XP)', async () => {
      // Streak de 10 jours consécutifs → plafond à 7 → bonus XP = STREAK_XP_BONUS[7] = 35
      const yesterday = new Date();
      yesterday.setUTCDate(yesterday.getUTCDate() - 1);
      yesterday.setUTCHours(0, 0, 0, 0);

      prismaMock.userProgress.findUnique
        .mockResolvedValueOnce(
          buildUserProgress(userId, {
            streakDays: 10, // déjà à 10
            totalXp: 500,
            level: 5,
            coins: 125,
            lastLoginDate: yesterday,
          }),
        )
        .mockResolvedValueOnce(
          buildUserProgress(userId, {
            streakDays: 11,
            totalXp: 535,
            level: 2,
            coins: 125,
          }),
        );
      prismaMock.userProgress.updateMany.mockResolvedValue({ count: 1 });
      prismaMock.userProgress.update.mockResolvedValue(
        buildUserProgress(userId, {
          streakDays: 11,
          totalXp: 535,
          level: 5,
          coins: 125,
        }),
      );
      prismaMock.xpTransaction.create.mockResolvedValue({});
      prismaMock.user.findUnique.mockResolvedValue({
        name: 'Test',
        image: null,
      });

      const result = await service.recordDailyLogin(userId);

      // Le bonus est plafonné à STREAK_XP_BONUS[min(newStreak, 7)] = STREAK_XP_BONUS[7] = 35
      expect(result.xpBonus).toBe(35);
    });

    it('should give XP bonus = 5 for day 1', async () => {
      // Premier enregistrement → streak 1 → STREAK_XP_BONUS[1] = 5
      prismaMock.userProgress.findUnique.mockResolvedValue(null);
      prismaMock.userProgress.create.mockResolvedValue(
        buildUserProgress(userId, {
          streakDays: 1,
          totalXp: 5,
          level: 1,
          coins: 0,
        }),
      );
      prismaMock.xpTransaction.create.mockResolvedValue({});
      prismaMock.user.findUnique.mockResolvedValue({
        name: 'Test',
        image: null,
      });

      const result = await service.recordDailyLogin(userId);

      expect(result.xpBonus).toBe(5);
    });

    it('should award coins on level up', async () => {
      const yesterday = new Date();
      yesterday.setUTCDate(yesterday.getUTCDate() - 1);
      yesterday.setUTCHours(0, 0, 0, 0);

      // XP juste avant le seuil de niveau 2 (500)
      prismaMock.userProgress.findUnique
        .mockResolvedValueOnce(
          buildUserProgress(userId, {
            streakDays: 1,
            totalXp: 490, // +10 XP (jour 2) → 500 → passage niveau 2
            level: 1,
            coins: 0,
            lastLoginDate: yesterday,
          }),
        )
        .mockResolvedValueOnce(
          buildUserProgress(userId, {
            streakDays: 2,
            totalXp: 500,
            level: 2,
            coins: 2, // 2 pièces pour niveau 2
          }),
        );
      prismaMock.userProgress.updateMany.mockResolvedValue({ count: 1 });
      prismaMock.userProgress.update.mockResolvedValue(
        buildUserProgress(userId, {
          streakDays: 2,
          totalXp: 500,
          level: 2,
          coins: 2, // 2 pièces pour niveau 2
        }),
      );
      prismaMock.xpTransaction.create.mockResolvedValue({});
      prismaMock.user.findUnique.mockResolvedValue({
        name: 'Test',
        image: null,
      });

      const result = await service.recordDailyLogin(userId);

      expect(result.progress.level).toBe(2);
      expect(result.progress.coins).toBe(2);
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // getProgression
  // ─────────────────────────────────────────────────────────────────────────

  describe('getProgression', () => {
    it('should return existing progress and game progressions', async () => {
      const userId = 'user-1';
      const progress = buildUserProgress(userId, { totalXp: 150, level: 3 });
      const games = [{ gameType: 'RIDDLE', unlockedLevelIndex: 2 }];

      prismaMock.userProgress.findUnique.mockResolvedValue(progress);
      prismaMock.gameProgression.findMany.mockResolvedValue(games);

      const result = await service.getProgression(userId);

      expect(result.progress).toEqual(
        expect.objectContaining({
          ...progress,
          effectiveStreakDays: 0,
          streakActive: false,
        }),
      );
      expect(result.games).toEqual(games);
    });

    it('should create userProgress if it does not exist', async () => {
      const userId = 'user-new';
      const newProgress = buildUserProgress(userId, { totalXp: 0, level: 0 });

      prismaMock.userProgress.findUnique.mockResolvedValue(null);
      prismaMock.userProgress.create.mockResolvedValue(newProgress);
      prismaMock.gameProgression.findMany.mockResolvedValue([]);

      const result = await service.getProgression(userId);

      expect(prismaMock.userProgress.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ userId, totalXp: 0, level: 0 }),
        }),
      );
      expect(result.progress).toEqual(
        expect.objectContaining({
          ...newProgress,
          effectiveStreakDays: 0,
          streakActive: false,
        }),
      );
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // syncProgression (KANTO-SEC-001 : blocage injection XP client)
  // ─────────────────────────────────────────────────────────────────────────

  describe('syncProgression', () => {
    const userId = 'user-sync';

    it('should reject arbitrary client xpTransactions with BadRequestException', async () => {
      await expect(
        service.syncProgression(userId, {
          xpTransactions: [
            { amount: 500, source: 'game_play', description: 'Spoofed XP' },
          ],
          games: [],
        }),
      ).rejects.toThrow(BadRequestException);

      expect(prismaMock.xpTransaction.create).not.toHaveBeenCalled();
      expect(prismaMock.userProgress.update).not.toHaveBeenCalled();
    });

    it('should sync bounded game progression monotonically without awarding XP', async () => {
      const progress = buildUserProgress(userId, {
        totalXp: 100,
        level: 0,
        coins: 0,
      });
      prismaMock.userProgress.findUnique.mockResolvedValue(progress);
      prismaMock.gameProgression.findUnique.mockResolvedValue({
        userId,
        gameType: 'puzzle_word',
        unlockedLevelIndex: 3,
        levelStars: { lvl_1: 2 },
      });
      prismaMock.gameProgression.upsert.mockResolvedValue({});
      prismaMock.gameProgression.findMany.mockResolvedValue([
        {
          userId,
          gameType: 'puzzle_word',
          unlockedLevelIndex: 20,
          levelStars: { lvl_1: 2, lvl_4: 3 },
        },
      ]);

      const res = await service.syncProgression(userId, {
        xpTransactions: [],
        games: [
          {
            gameType: 'puzzle_word',
            unlockedLevelIndex: 999,
            levelStars: { lvl_4: 5, lvl_bad: -2 },
          },
        ],
      });

      expect(prismaMock.xpTransaction.create).not.toHaveBeenCalled();
      expect(prismaMock.gameProgression.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          update: expect.objectContaining({
            unlockedLevelIndex: { set: 20 },
            levelStars: expect.objectContaining({
              lvl_1: 2,
              lvl_4: 3,
              lvl_bad: 0,
            }),
          }),
        }),
      );
      expect(res.games).toHaveLength(1);
    });
  });

  describe('awardVerifiedXp & claimReadingXp & completeTimelineStage', () => {
    const userId = 'user-verified';

    it('awardVerifiedXp should respect coinsConfig and deduplicate when deduplicate=true', async () => {
      redisMock.get.mockResolvedValueOnce({ enabled: false });
      const progress = buildUserProgress(userId, {
        totalXp: 490,
        level: 1,
        coins: 0,
      });
      prismaMock.xpTransaction.findFirst.mockResolvedValueOnce(null);
      prismaMock.userProgress.findUnique.mockResolvedValue(progress);
      prismaMock.userProgress.update
        .mockResolvedValueOnce({
          ...progress,
          totalXp: 520,
          level: 1,
          coins: 0,
        })
        .mockResolvedValueOnce({
          ...progress,
          totalXp: 520,
          level: 2,
          coins: 0,
        });
      prismaMock.xpTransaction.create.mockResolvedValue({});
      prismaMock.user.findUnique.mockResolvedValue({
        name: 'Test',
        image: null,
      });

      const first = await service.awardVerifiedXp({
        userId,
        amount: 30,
        source: 'GAME_RIDDLE:sess_1',
        deduplicate: true,
      });

      expect(first.awarded).toBe(true);
      expect(first.level).toBe(2);
      expect(first.coins).toBe(0);

      prismaMock.xpTransaction.findFirst.mockResolvedValueOnce({ id: 'tx_1' });
      const second = await service.awardVerifiedXp({
        userId,
        amount: 30,
        source: 'GAME_RIDDLE:sess_1',
        deduplicate: true,
      });
      expect(second.awarded).toBe(false);
      expect(second.xpAwarded).toBe(0);
    });

    it('claimReadingXp should enforce min 15s, cap item XP at 3, enforce 30 XP daily cap and report proverb_read', async () => {
      await expect(
        service.claimReadingXp(userId, {
          itemId: 'item_1',
          itemType: 'item',
          activeSeconds: 5,
        }),
      ).rejects.toThrow(BadRequestException);

      prismaMock.xpTransaction.aggregate.mockResolvedValueOnce({
        _sum: { amount: 10 },
      });
      prismaMock.xpTransaction.findFirst.mockResolvedValueOnce(null);
      prismaMock.userProgress.findUnique.mockResolvedValue(
        buildUserProgress(userId, { totalXp: 50, level: 0 }),
      );
      prismaMock.userProgress.update.mockResolvedValue(
        buildUserProgress(userId, { totalXp: 53, level: 0 }),
      );
      prismaMock.xpTransaction.create.mockResolvedValue({});
      prismaMock.user.findUnique.mockResolvedValue({
        name: 'Test',
        image: null,
      });

      const res = await service.claimReadingXp(userId, {
        itemId: 'item_1',
        itemType: 'item',
        activeSeconds: 600,
      });

      expect(res.xpAwarded).toBe(3);
      expect(
        playerChallengeServiceMock.recordVerifiedProgress,
      ).toHaveBeenCalledWith(
        userId,
        expect.objectContaining({
          actionType: 'proverb_read',
          eventId: 'reading:item_1',
        }),
      );

      // Plafond journalier 30 XP atteint
      prismaMock.xpTransaction.aggregate.mockResolvedValueOnce({
        _sum: { amount: 30 },
      });
      prismaMock.userProgress.findUnique.mockResolvedValueOnce(
        buildUserProgress(userId, { totalXp: 53, level: 0 }),
      );
      const capped = await service.claimReadingXp(userId, {
        milestone: 10,
      });
      expect(capped.xpAwarded).toBe(0);
      expect(capped.dailyCapReached).toBe(true);
    });

    it('completeTimelineStage should verify score, deduplicate XP and notify PlayerChallenge', async () => {
      prismaMock.xpTransaction.count.mockResolvedValueOnce(0);
      prismaMock.xpTransaction.findFirst.mockResolvedValueOnce(null);
      prismaMock.userProgress.findUnique.mockResolvedValue(
        buildUserProgress(userId, { totalXp: 0, level: 0 }),
      );
      prismaMock.userProgress.update.mockResolvedValue(
        buildUserProgress(userId, { totalXp: 45, level: 0 }),
      );
      prismaMock.xpTransaction.create.mockResolvedValue({});
      prismaMock.gameProgression.findUnique.mockResolvedValue(null);
      prismaMock.gameProgression.upsert.mockResolvedValue({});
      prismaMock.user.findUnique.mockResolvedValue({
        name: 'Test',
        image: null,
      });

      const res = await service.completeTimelineStage(userId, {
        themeId: 'HIST',
        levelNumber: 1,
        perfectRounds: 3,
        totalRounds: 4,
        stars: 3,
        passed: true,
      });

      expect(res.success).toBe(true);
      expect(res.xpAwarded).toBe(45);
      expect(
        playerChallengeServiceMock.recordVerifiedProgress,
      ).toHaveBeenCalledWith(
        userId,
        expect.objectContaining({
          actionType: 'any_game_played',
          eventId: 'timeline:HIST:1',
        }),
      );
    });
  });

  describe('recordDailyLogin (concurrence)', () => {
    it('should return already_recorded when concurrent updateMany claims 0 rows', async () => {
      const yesterday = new Date();
      yesterday.setUTCDate(yesterday.getUTCDate() - 1);
      yesterday.setUTCHours(0, 0, 0, 0);

      prismaMock.userProgress.findUnique
        .mockResolvedValueOnce(
          buildUserProgress('user-race', {
            streakDays: 4,
            totalXp: 100,
            level: 0,
            coins: 0,
            lastLoginDate: yesterday,
          }),
        )
        .mockResolvedValueOnce(
          buildUserProgress('user-race', {
            streakDays: 5,
            totalXp: 125,
            level: 0,
            coins: 0,
          }),
        );
      prismaMock.userProgress.updateMany.mockResolvedValue({ count: 0 });

      const result = await service.recordDailyLogin('user-race');
      expect(result.streakStatus).toBe('already_recorded');
      expect(result.xpBonus).toBe(0);
      expect(prismaMock.xpTransaction.create).not.toHaveBeenCalled();
    });
  });

  // ─────────────────────────────────────────────────────────────────────────
  // replaceProgression (KANTO-SEC-001 : compte vierge uniquement, <= 300 XP)
  // ─────────────────────────────────────────────────────────────────────────

  describe('replaceProgression', () => {
    const userId = 'user-replace';

    it('should reject XP above MAX_VIRGIN_REPLACE_XP (300) with BadRequestException', async () => {
      await expect(
        service.replaceProgression(userId, {
          totalXp: 100000,
          level: 20,
          coins: 5000,
          streakDays: 365,
          games: [],
          xpTransactions: [],
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject non-virgin account with ForbiddenException', async () => {
      prismaMock.userProgress.findUnique.mockResolvedValueOnce(
        buildUserProgress(userId, { totalXp: 50, coins: 0, streakDays: 1 }),
      );
      prismaMock.gameProgression.count.mockResolvedValueOnce(0);

      await expect(
        service.replaceProgression(userId, {
          totalXp: 250,
          level: 1,
          coins: 5000,
          streakDays: 99,
          games: [],
          xpTransactions: [],
        }),
      ).rejects.toThrow(ForbiddenException);

      expect(prismaMock.userProgress.upsert).not.toHaveBeenCalled();
    });

    it('should reject virgin userProgress that already has gameProgression records', async () => {
      prismaMock.userProgress.findUnique.mockResolvedValueOnce(null);
      prismaMock.gameProgression.count.mockResolvedValueOnce(2);

      await expect(
        service.replaceProgression(userId, {
          totalXp: 100,
          level: 0,
          coins: 0,
          streakDays: 0,
          games: [],
          xpTransactions: [],
        }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should clamp negative XP, ignore client coins/streak and onboard virgin account cleanly', async () => {
      prismaMock.userProgress.findUnique.mockResolvedValueOnce(null);
      prismaMock.gameProgression.count.mockResolvedValueOnce(0);
      prismaMock.userProgress.upsert.mockResolvedValue(
        buildUserProgress(userId, {
          totalXp: 0,
          level: 0,
          coins: 0,
          streakDays: 0,
        }),
      );
      prismaMock.gameProgression.findMany.mockResolvedValue([]);
      prismaMock.user.findUnique.mockResolvedValue({
        name: 'Test',
        image: null,
      });

      await service.replaceProgression(userId, {
        totalXp: -500,
        level: 10,
        coins: 9999,
        streakDays: 99,
        games: [],
        xpTransactions: [],
      });

      expect(prismaMock.userProgress.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          update: expect.objectContaining({
            totalXp: 0,
            level: 0,
            coins: 0,
            streakDays: 0,
          }),
        }),
      );
    });

    it('should onboard virgin account <= 300 XP with server coins=0 and single merge transaction', async () => {
      prismaMock.userProgress.findUnique.mockResolvedValueOnce(null);
      prismaMock.gameProgression.count.mockResolvedValueOnce(0);
      prismaMock.userProgress.upsert.mockResolvedValue(
        buildUserProgress(userId, {
          totalXp: 100,
          level: 0,
          coins: 0,
          streakDays: 0,
        }),
      );
      prismaMock.gameProgression.deleteMany.mockResolvedValue({ count: 0 });
      prismaMock.gameProgression.create.mockResolvedValue({});
      prismaMock.xpTransaction.create.mockResolvedValue({});
      prismaMock.gameProgression.findMany.mockResolvedValue([]);
      prismaMock.user.findUnique.mockResolvedValue({
        name: 'Test',
        image: null,
      });

      await service.replaceProgression(userId, {
        totalXp: 100,
        level: 9,
        coins: 5000,
        streakDays: 10,
        games: [
          {
            gameType: 'RIDDLE',
            unlockedLevelIndex: 2,
            levelStars: { '0': 3, '1': 5, '2': 1 },
          },
        ],
        xpTransactions: [
          { amount: 9999, source: 'game_play', description: 'Ignored spoof' },
        ],
      });

      expect(prismaMock.userProgress.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          update: expect.objectContaining({
            totalXp: 100,
            level: 0,
            coins: 0,
            streakDays: 0,
          }),
        }),
      );
      expect(prismaMock.gameProgression.deleteMany).toHaveBeenCalledWith({
        where: { userId },
      });
      expect(prismaMock.gameProgression.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            unlockedLevelIndex: 2,
            levelStars: { '0': 3, '1': 3, '2': 1 },
          }),
        }),
      );
      expect(prismaMock.xpTransaction.create).toHaveBeenCalledTimes(1);
      expect(prismaMock.xpTransaction.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            amount: 100,
            source: 'guest_onboarding_merge',
          }),
        }),
      );
    });
  });
});
