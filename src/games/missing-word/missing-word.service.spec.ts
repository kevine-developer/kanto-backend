import { jest } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { MissingWordService } from './missing-word.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ProgressionService } from '../../progression/progression.service.js';
import { PlayerChallengeService } from '../player-challenge/player-challenge.service.js';
import {
  createPrismaMock,
  type PrismaMock,
} from '../../test-utils/mock-prisma.factory.js';

describe('MissingWordService', () => {
  let service: MissingWordService;
  let prismaMock: PrismaMock;
  let progressionMock: { awardVerifiedXp: jest.Mock<any, any> };
  let playerChallengeMock: { recordVerifiedProgress: jest.Mock<any, any> };

  beforeEach(async () => {
    prismaMock = createPrismaMock();
    progressionMock = {
      awardVerifiedXp: jest.fn<any, any>().mockResolvedValue({
        awarded: true,
        xpAwarded: 39,
        totalXp: 139,
        level: 0,
        coins: 0,
        streakDays: 0,
      }),
    };
    playerChallengeMock = {
      recordVerifiedProgress: jest.fn<any, any>().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MissingWordService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: ProgressionService, useValue: progressionMock },
        { provide: PlayerChallengeService, useValue: playerChallengeMock },
      ],
    }).compile();

    service = module.get<MissingWordService>(MissingWordService);
  });

  it('recalcule le score réel côté serveur depuis missingWordQuestion lorsque les IDs existent en base', async () => {
    (
      prismaMock.missingWordQuestion.findMany as jest.Mock
    ).mockResolvedValueOnce([
      { id: 'q1', correctWord: 'Fitiavana' },
      { id: 'q2', correctWord: 'Firaisankina' },
    ]);
    (prismaMock.xpTransaction.count as jest.Mock).mockResolvedValueOnce(0);
    (prismaMock.gameProgression.findUnique as jest.Mock).mockResolvedValueOnce(
      null,
    );
    (prismaMock.gameProgression.upsert as jest.Mock).mockResolvedValueOnce({});

    // Tentative de triche client : envoie correctCount=2 alors qu'une seule réponse correspond
    const res = await service.completeLevel('usr_1', {
      themeId: 'OFFICIAL',
      levelNumber: 1,
      answers: [
        { questionId: 'q1', selectedWord: 'fitiavana' },
        { questionId: 'q2', selectedWord: 'fialonana' },
      ],
      correctCount: 2,
      totalQuestions: 2,
      stars: 3,
      passed: true,
    });

    expect(res.verifiedCorrect).toBe(1);
    expect(progressionMock.awardVerifiedXp).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 12,
        source: 'GAME_MISSING_WORD:OFFICIAL:1',
        deduplicate: true,
      }),
    );
  });

  it('crédite XP dédupliqué et met à jour GameProgression pour un thème curaté', async () => {
    (prismaMock.xpTransaction.count as jest.Mock).mockResolvedValueOnce(0);
    (prismaMock.gameProgression.findUnique as jest.Mock).mockResolvedValueOnce(
      null,
    );
    (prismaMock.gameProgression.upsert as jest.Mock).mockResolvedValueOnce({});

    const res = await service.completeLevel('usr_1', {
      themeId: 'PROV',
      levelNumber: 2,
      correctCount: 2,
      totalQuestions: 2,
      stars: 3,
      passed: true,
    });

    expect(res.verifiedCorrect).toBe(2);
    expect(res.xpAwarded).toBe(39);
    expect(playerChallengeMock.recordVerifiedProgress).toHaveBeenCalledWith(
      'usr_1',
      expect.objectContaining({
        actionType: 'any_game_played',
        eventId: 'missing_word:PROV:2',
      }),
    );
  });

  it('rejette si correctCount > totalQuestions', async () => {
    await expect(
      service.completeLevel('usr_1', {
        themeId: 'PROV',
        levelNumber: 1,
        correctCount: 8,
        totalQuestions: 5,
        stars: 3,
        passed: true,
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
