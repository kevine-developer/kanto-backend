import { IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { MAX_ADMIN_XP_DELTA } from '../progression.constants.js';

export class AdjustXpDto {
  @IsNumber()
  @Min(-MAX_ADMIN_XP_DELTA)
  @Max(MAX_ADMIN_XP_DELTA)
  @Type(() => Number)
  xpDelta: number;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}
