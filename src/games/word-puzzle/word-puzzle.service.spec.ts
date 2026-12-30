import { jest } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { WordPuzzleService } from './word-puzzle.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ProgressionService } from '../../progression/progression.service.js';
import { PlayerChallengeService } from '../player-challenge/player-challenge.service.js';
import {
  createPrismaMock,
  type PrismaMock,
} from '../../test-utils/mock-prisma.factory.js';

describe('WordPuzzleService', () => {
  let service: WordPuzzleService;
  let prismaMock: PrismaMock;
  let progressionMock: { awardVerifiedXp: jest.Mock<any, any> };
  let playerChallengeMock: { recordVerifiedProgress: jest.Mock<any, any> };

  beforeEach(async () => {
    prismaMock = createPrismaMock();
    progressionMock = {
      awardVerifiedXp: jest.fn<any, any>().mockResolvedValue({
        awarded: true,
        xpAwarded: 40,
        totalXp: 140,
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
        WordPuzzleService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: ProgressionService, useValue: progressionMock },
        { provide: PlayerChallengeService, useValue: playerChallengeMock },
      ],
    }).compile();

    service = module.get<WordPuzzleService>(WordPuzzleService);
  });

  it('recalcule le score réel côté serveur depuis wordPuzzleSentence lorsque les IDs existent en base', async () => {
    (prismaMock.wordPuzzleSentence.findMany as jest.Mock).mockResolvedValueOnce(
      [
        { id: 's1', malagasy: 'Ny hevitra dia mampiray.' },
        { id: 's2', malagasy: 'Ny teny mamy maharesy lahatra.' },
      ],
    );
    (prismaMock.xpTransaction.count as jest.Mock).mockResolvedValueOnce(0);
    (prismaMock.gameProgression.findUnique as jest.Mock).mockResolvedValueOnce(
      null,
    );
    (prismaMock.gameProgression.upsert as jest.Mock).mockResolvedValueOnce({});

    // Le client prétend 2/2 et passed=true mais ses deux phrases sont fausses
    const res = await service.completeLevel('usr_1', {
      themeId: 'OFFICIAL',
      levelNumber: 1,
      answers: [
        { sentenceId: 's1', assembledSentence: 'mampiray ny' },
        { sentenceId: 's2', assembledSentence: 'diso tanteraka' },
      ],
      correctCount: 2,
      totalQuestions: 2,
      stars: 3,
      passed: true,
    });

    expect(res.verifiedCorrect).toBe(0);
    expect(res.xpAwarded).toBe(0);
    expect(progressionMock.awardVerifiedXp).not.toHaveBeenCalled();
  });

  it('crédite XP dédupliqué, met à jour gameProgression et déclenche PlayerChallenge pour une partie valide', async () => {
    (prismaMock.wordPuzzleSentence.findMany as jest.Mock).mockResolvedValueOnce(
      [
        { id: 's1', malagasy: 'Ny hevitra dia mampiray.' },
        { id: 's2', malagasy: 'Ny teny mamy maharesy lahatra.' },
      ],
    );
    (prismaMock.xpTransaction.count as jest.Mock).mockResolvedValueOnce(0);
    (prismaMock.gameProgression.findUnique as jest.Mock).mockResolvedValueOnce(
      null,
    );
    (prismaMock.gameProgression.upsert as jest.Mock).mockResolvedValueOnce({});

    const res = await service.completeLevel('usr_1', {
      themeId: 'OFFICIAL',
      levelNumber: 1,
      answers: [
        { sentenceId: 's1', assembledSentence: 'Ny hevitra dia mampiray .' },
        {
          sentenceId: 's2',
          assembledSentence: 'Ny teny mamy maharesy lahatra.',
        },
      ],
      correctCount: 2,
      totalQuestions: 2,
      stars: 3,
      passed: true,
    });

    expect(res.verifiedCorrect).toBe(2);
    expect(res.xpAwarded).toBe(40);
    expect(progressionMock.awardVerifiedXp).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'usr_1',
        source: 'GAME_WORD_PUZZLE:OFFICIAL:1',
        deduplicate: true,
      }),
    );
    expect(playerChallengeMock.recordVerifiedProgress).toHaveBeenCalledWith(
      'usr_1',
      expect.objectContaining({
        actionType: 'any_game_played',
        eventId: 'word_puzzle:OFFICIAL:1',
      }),
    );
  });

  it('rejette si correctCount > totalQuestions', async () => {
    await expect(
      service.completeLevel('usr_1', {
        themeId: 'PROV',
        levelNumber: 1,
        correctCount: 5,
        totalQuestions: 3,
        stars: 3,
        passed: true,
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
