import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateLevelDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  levelNumber!: number;

  @IsNotEmpty()
  @IsString()
  titleMg!: string;

  @IsOptional()
  @IsString()
  titleFr?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(['EASY', 'MEDIUM', 'HARD', 'EXPERT'])
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD' | 'EXPERT';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  passThreshold?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  totalSentences?: number;

  @IsOptional()
  @IsEnum(['DRAFT', 'PUBLISHED', 'ARCHIVED'])
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
}

export class UpdateLevelDto {
  @IsOptional()
  @IsString()
  titleMg?: string;

  @IsOptional()
  @IsString()
  titleFr?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(['EASY', 'MEDIUM', 'HARD', 'EXPERT'])
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD' | 'EXPERT';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  passThreshold?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  totalSentences?: number;

  @IsOptional()
  @IsEnum(['DRAFT', 'PUBLISHED', 'ARCHIVED'])
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
}

export class CreateSentenceDto {
  @IsNotEmpty()
  @IsString()
  levelId!: string;

  @Type(() => Number)
  @IsInt()
  orderIndex!: number;

  @IsNotEmpty()
  @IsString()
  malagasy!: string;

  @IsNotEmpty()
  @IsString()
  french!: string;

  @IsOptional()
  @IsString()
  hint?: string;

  @IsOptional()
  @IsString()
  explanationMg?: string;

  @IsOptional()
  @IsString()
  explanationFr?: string;

  @IsOptional()
  @IsEnum(['DRAFT', 'PUBLISHED', 'ARCHIVED'])
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
}

export class UpdateSentenceDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  orderIndex?: number;

  @IsOptional()
  @IsString()
  malagasy?: string;

  @IsOptional()
  @IsString()
  french?: string;

  @IsOptional()
  @IsString()
  hint?: string;

  @IsOptional()
  @IsString()
  explanationMg?: string;

  @IsOptional()
  @IsString()
  explanationFr?: string;

  @IsOptional()
  @IsEnum(['DRAFT', 'PUBLISHED', 'ARCHIVED'])
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
}

export class ReorderSentencesDto {
  @IsArray()
  @IsString({ each: true })
  sentenceIds!: string[];
}

export class WordPuzzleAnswerSubmissionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  sentenceId!: string;

  @IsString()
  @MaxLength(500)
  assembledSentence!: string;
}

export class CompleteWordPuzzleLevelDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  @Matches(/^[a-zA-Z0-9_-]+$/)
  themeId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  levelNumber!: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => WordPuzzleAnswerSubmissionDto)
  answers?: WordPuzzleAnswerSubmissionDto[];

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(30)
  correctCount!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(30)
  totalQuestions!: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(3)
  stars!: number;

  @IsBoolean()
  passed!: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(3600)
  durationSeconds?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(20)
  unlockedLevelIndex?: number;

  @IsOptional()
  @IsObject()
  levelStars?: Record<string, number>;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  timezone?: string;
}
