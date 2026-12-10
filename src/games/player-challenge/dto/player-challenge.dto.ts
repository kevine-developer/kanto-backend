import type { ChallengeStatusValue } from '../../daily-challenge/dto/daily-challenge.dto.js';

export type ChallengeCategoryValue =
  | 'QUIZ'
  | 'RIDDLE'
  | 'TRUE_FALSE'
  | 'CULTURE'
  | 'REVISION'
  | 'GENERAL';

export interface PlayerChallengeItemDto {
  id: string;
  challengeId: string;
  code: string;
  titleFr: string;
  titleMg: string;
  descriptionFr: string;
  descriptionMg: string;
  category: ChallengeCategoryValue;
  actionType: string;
  validationConditionFr: string;
  validationConditionMg: string;
  currentProgress: number;
  targetCount: number;
  xpReward: number;
  coinsReward: number;
  rewardClaimed: boolean;
  status: ChallengeStatusValue;
  assignedDateKey: string;
  createdAt: string;
  expiresAt: string;
  completedAt: string | null;
}

export interface PlayerChallengesOverviewDto {
  dateKey: string;
  timezone: string;
  activeChallenges: PlayerChallengeItemDto[];
  catalogExhausted: boolean;
  totalAssignedCount: number;
  totalCatalogCount: number;
  requiresAuth?: boolean;
}

export class ReportPlayerChallengeProgressDto {
  actionType!: string;
  eventId!: string;
  amount?: number;
  timezone?: string;
  metadata?: {
    accuracy?: number;
  };
}

export interface ClaimPlayerChallengeResultDto {
  success: boolean;
  xpAwarded: number;
  coinsAwarded: number;
  challenge: PlayerChallengeItemDto;
}

export interface PlayerChallengeHistoryResponseDto {
  items: PlayerChallengeItemDto[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}
