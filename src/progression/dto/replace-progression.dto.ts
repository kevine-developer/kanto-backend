import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  MAX_REPLACE_COINS,
  MAX_REPLACE_STREAK,
  MAX_REPLACE_XP,
  MAX_SYNC_BATCH_SIZE,
} from '../progression.constants.js';

export class ReplaceGameProgressionDto {
  @IsString()
  @MaxLength(60)
  gameType: string;

  @IsInt()
  @Min(0)
  @Max(1000)
  unlockedLevelIndex: number;

  @IsObject()
  levelStars: Record<string, number>;
}

export class ReplaceXpTransactionDto {
  @IsNumber()
  @Min(0)
  @Max(10000)
  amount: number;

  @IsString()
  @MaxLength(160)
  source: string;

  @IsString()
  @MaxLength(300)
  @IsOptional()
  description?: string;
}

export class ReplaceProgressionDto {
  @IsNumber()
  @Min(0)
  @Max(MAX_REPLACE_XP)
  totalXp: number;

  @IsInt()
  @Min(0)
  @Max(100)
  level: number;

  @IsInt()
  @Min(0)
  @Max(MAX_REPLACE_COINS)
  coins: number;

  @IsInt()
  @Min(0)
  @Max(MAX_REPLACE_STREAK)
  streakDays: number;

  @IsArray()
  @ArrayMaxSize(MAX_SYNC_BATCH_SIZE)
  @ValidateNested({ each: true })
  @Type(() => ReplaceXpTransactionDto)
  @IsOptional()
  xpTransactions?: ReplaceXpTransactionDto[];

  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => ReplaceGameProgressionDto)
  @IsOptional()
  games?: ReplaceGameProgressionDto[];
}
