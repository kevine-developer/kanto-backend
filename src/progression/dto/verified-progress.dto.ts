import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const ALLOWED_READING_ITEM_TYPES = [
  'item',
  'citation',
  'conte',
  'kabary',
  'poesie',
  'recitation',
  'civic',
  'word',
] as const;

export class ClaimReadingXpDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  @Matches(/^[a-zA-Z0-9_.:-]+$/)
  itemId?: string;

  @IsOptional()
  @IsIn(ALLOWED_READING_ITEM_TYPES)
  itemType?: (typeof ALLOWED_READING_ITEM_TYPES)[number];

  @IsOptional()
  @IsInt()
  @Min(15)
  @Max(3600)
  activeSeconds?: number;

  @IsOptional()
  @IsInt()
  @Min(10)
  @Max(1000)
  milestone?: number;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  timezone?: string;
}

export class CompleteTimelineStageDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  @Matches(/^[a-zA-Z0-9_-]+$/)
  themeId!: string;

  @IsInt()
  @Min(1)
  @Max(20)
  levelNumber!: number;

  @IsInt()
  @Min(0)
  @Max(20)
  perfectRounds!: number;

  @IsInt()
  @Min(1)
  @Max(20)
  totalRounds!: number;

  @IsInt()
  @Min(0)
  @Max(3)
  stars!: number;

  @IsBoolean()
  passed!: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(3600)
  durationSeconds?: number;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  timezone?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(20)
  unlockedLevelIndex?: number;

  @IsOptional()
  @IsObject()
  levelStars?: Record<string, number>;
}
