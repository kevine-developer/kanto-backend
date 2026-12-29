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
import { MAX_SYNC_BATCH_SIZE } from '../progression.constants.js';

export class SyncGameProgressionDto {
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

export class SyncXpTransactionDto {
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

export class SyncProgressionDto {
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => SyncGameProgressionDto)
  @IsOptional()
  games?: SyncGameProgressionDto[];

  @IsArray()
  @ArrayMaxSize(MAX_SYNC_BATCH_SIZE)
  @ValidateNested({ each: true })
  @Type(() => SyncXpTransactionDto)
  @IsOptional()
  xpTransactions?: SyncXpTransactionDto[];
}
