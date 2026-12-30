import { jest } from '@jest/globals';
import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AuthGuard } from '../../auth/index.js';
import { PlayerChallengeController } from './player-challenge.controller.js';
import { PlayerChallengeService } from './player-challenge.service.js';

describe('PlayerChallengeController', () => {
  let controller: PlayerChallengeController;
  let serviceMock: {
    getOverview: jest.Mock<(...args: any[]) => Promise<any>>;
    claimReward: jest.Mock<(...args: any[]) => Promise<any>>;
    getHistory: jest.Mock<(...args: any[]) => Promise<any>>;
  };

  beforeEach(async () => {
    serviceMock = {
      getOverview: jest.fn<(...args: any[]) => Promise<any>>(),
      claimReward: jest.fn<(...args: any[]) => Promise<any>>(),
      getHistory: jest.fn<(...args: any[]) => Promise<any>>(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PlayerChallengeController],
      providers: [{ provide: PlayerChallengeService, useValue: serviceMock }],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<PlayerChallengeController>(
      PlayerChallengeController,
    );
  });

  it('refuse toute soumission directe HTTP sur POST /games/player-challenges/progress (KANTO-SEC-001)', () => {
    expect(() => controller.reportProgress()).toThrow(ForbiddenException);
  });
});
