import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export enum DailyChallengeType {
  QUIZ = 'QUIZ',
  TRUE_FALSE = 'TRUE_FALSE',
  RIDDLE = 'RIDDLE',
}

export type ChallengeStatusValue =
  | 'AVAILABLE'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'FAILED'
  | 'EXPIRED';

export interface DailyChallengePublicDto {
  date: string;
  type: DailyChallengeType;
  titleFr: string;
  titleMg: string;
  badgeLabelFr: string;
  badgeLabelMg: string;
  id: string;
  promptFr: string;
  promptMg: string;
  options: string[];
  clue?: string | null;
  coverImage?: string | null;
  xpReward: number;
  // Champs persistés pour utilisateur authentifié
  assignmentId?: string;
  status?: ChallengeStatusValue;
  attemptsCount?: number;
  maxAttempts?: number;
  userAnswer?: string | null;
  isCorrect?: boolean | null;
  xpAwarded?: number;
  explanationFr?: string | null;
  explanationMg?: string | null;
  expiresAt?: string;
  completedAt?: string | null;
  exhausted?: boolean;
  requiresAuth?: boolean;
}

export class SubmitDailyAnswerDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  questionId!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  userAnswer!: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  timezone?: string;
}

export interface DailyChallengeAnswerResultDto {
  isCorrect: boolean;
  correctAnswer: string;
  correctAnswerIndex?: number;
  explanationMg?: string | null;
  explanationFr?: string | null;
  clue?: string | null;
  xpAwarded: number;
  status?: ChallengeStatusValue;
  attemptsCount?: number;
  maxAttempts?: number;
  completedAt?: string | null;
}

export interface DailyChallengeHistoryItemDto {
  id: string;
  dateKey: string;
  type: DailyChallengeType;
  questionId: string;
  titleFr: string;
  titleMg: string;
  promptFr: string;
  promptMg: string;
  status: ChallengeStatusValue;
  attemptsCount: number;
  maxAttempts: number;
  userAnswer: string | null;
  isCorrect: boolean | null;
  xpReward: number;
  xpAwarded: number;
  createdAt: string;
  expiresAt: string;
  completedAt: string | null;
}

export interface DailyChallengeHistoryResponseDto {
  items: DailyChallengeHistoryItemDto[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}
