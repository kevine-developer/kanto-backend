import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { TargetContentType } from '../../../generated/prisma/client.js';

export class ToggleUniversalFavoriteDto {
  @IsEnum(TargetContentType)
  targetType!: TargetContentType;

  @IsString()
  @IsNotEmpty()
  targetId!: string;
}

export class CreateUserCollectionDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsBoolean()
  @IsOptional()
  isPublic?: boolean = false;
}

export class UpdateUserCollectionDto {
  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  description?: string | null;

  @IsBoolean()
  @IsOptional()
  isPublic?: boolean;
}

export class AddCollectionItemDto {
  @IsEnum(TargetContentType)
  targetType!: TargetContentType;

  @IsString()
  @IsNotEmpty()
  targetId!: string;

  @IsString()
  @IsOptional()
  note?: string;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  orderIndex?: number = 0;
}
