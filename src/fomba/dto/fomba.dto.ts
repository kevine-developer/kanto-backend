import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { FombaCategory } from '../../../generated/prisma/client.js';

export class FindFombaQueryDto {
  @IsOptional()
  @IsEnum(FombaCategory)
  category?: FombaCategory;

  @IsOptional()
  @IsString()
  search?: string;
}

export class CreateFombaProtocolDto {
  @IsOptional()
  @IsString()
  slug?: string;

  @IsEnum(FombaCategory)
  category!: FombaCategory;

  @IsString()
  titleFr!: string;

  @IsString()
  titleMg!: string;

  @IsOptional()
  @IsString()
  subtitleFr?: string;

  @IsOptional()
  @IsString()
  subtitleMg?: string;

  @IsString()
  contextFr!: string;

  @IsString()
  contextMg!: string;

  @IsArray()
  stepsJson!: Record<string, unknown>[];

  @IsArray()
  phrasesJson!: Record<string, unknown>[];

  @IsOptional()
  @IsArray()
  dosFr?: string[];

  @IsOptional()
  @IsArray()
  dosMg?: string[];

  @IsOptional()
  @IsArray()
  avoidsFr?: string[];

  @IsOptional()
  @IsArray()
  avoidsMg?: string[];

  @IsOptional()
  @IsString()
  regionNotesFr?: string;

  @IsOptional()
  @IsString()
  regionNotesMg?: string;

  @IsOptional()
  @IsString()
  relatedKabarySlug?: string;

  @IsOptional()
  @IsString()
  relatedTrackSlug?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  orderIndex?: number;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;
}

export class UpdateFombaProtocolDto {
  @IsOptional()
  @IsEnum(FombaCategory)
  category?: FombaCategory;

  @IsOptional()
  @IsString()
  titleFr?: string;

  @IsOptional()
  @IsString()
  titleMg?: string;

  @IsOptional()
  @IsString()
  subtitleFr?: string;

  @IsOptional()
  @IsString()
  subtitleMg?: string;

  @IsOptional()
  @IsString()
  contextFr?: string;

  @IsOptional()
  @IsString()
  contextMg?: string;

  @IsOptional()
  @IsArray()
  stepsJson?: Record<string, unknown>[];

  @IsOptional()
  @IsArray()
  phrasesJson?: Record<string, unknown>[];

  @IsOptional()
  @IsArray()
  dosFr?: string[];

  @IsOptional()
  @IsArray()
  dosMg?: string[];

  @IsOptional()
  @IsArray()
  avoidsFr?: string[];

  @IsOptional()
  @IsArray()
  avoidsMg?: string[];

  @IsOptional()
  @IsString()
  regionNotesFr?: string;

  @IsOptional()
  @IsString()
  regionNotesMg?: string;

  @IsOptional()
  @IsString()
  relatedKabarySlug?: string;

  @IsOptional()
  @IsString()
  relatedTrackSlug?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  orderIndex?: number;

  @IsOptional()
  @IsBoolean()
  isPublished?: boolean;

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;
}
