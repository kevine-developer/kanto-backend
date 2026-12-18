import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  ContentLocale,
  EpistemicStatus,
  HeritageDisplayLayout,
  HeritageEntryType,
  HeritagePole,
  HeritageRelationType,
  HeritageTranslationStatus,
  SourceReliabilityTier,
  SourceType,
} from '../../../generated/prisma/client.js';

export class QueryHeritageEntriesDto {
  @IsEnum(HeritagePole)
  @IsOptional()
  pole?: HeritagePole;

  @IsString()
  @IsOptional()
  categorySlug?: string;

  @IsEnum(HeritageEntryType)
  @IsOptional()
  entryType?: HeritageEntryType;

  @IsEnum(EpistemicStatus)
  @IsOptional()
  epistemicStatus?: EpistemicStatus;

  @IsString()
  @IsOptional()
  regionId?: string;

  @IsString()
  @IsOptional()
  provinceCode?: string;

  @IsString()
  @IsOptional()
  era?: string;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  startYear?: number;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  endYear?: number;

  @IsBoolean()
  @Type(() => Boolean)
  @IsOptional()
  featured?: boolean;

  @IsBoolean()
  @Type(() => Boolean)
  @IsOptional()
  unknownDates?: boolean;

  @IsBoolean()
  @Type(() => Boolean)
  @IsOptional()
  strictLocale?: boolean;

  @IsString()
  @IsOptional()
  q?: string;

  @IsString()
  @IsOptional()
  lang?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit?: number = 40;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;
}

export class CreateHeritageCategoryDto {
  @IsString()
  @IsNotEmpty()
  slug!: string;

  @IsEnum(HeritagePole)
  pole!: HeritagePole;

  @IsString()
  @IsOptional()
  parentId?: string;

  @IsString()
  @IsNotEmpty()
  titleFr!: string;

  @IsString()
  @IsNotEmpty()
  titleMg!: string;

  @IsString()
  @IsOptional()
  subtitleFr?: string;

  @IsString()
  @IsOptional()
  subtitleMg?: string;

  @IsString()
  @IsOptional()
  descriptionFr?: string;

  @IsString()
  @IsOptional()
  descriptionMg?: string;

  @IsString()
  @IsOptional()
  icon?: string;

  @IsString()
  @IsOptional()
  accentColor?: string;

  @IsString()
  @IsOptional()
  coverImageUrl?: string;

  @IsEnum(HeritageDisplayLayout)
  @IsOptional()
  defaultLayout?: HeritageDisplayLayout = HeritageDisplayLayout.GRID;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  orderIndex?: number = 0;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean = true;
}

export class UpdateHeritageCategoryDto {
  @IsEnum(HeritagePole)
  @IsOptional()
  pole?: HeritagePole;

  @IsString()
  @IsOptional()
  parentId?: string | null;

  @IsString()
  @IsOptional()
  titleFr?: string;

  @IsString()
  @IsOptional()
  titleMg?: string;

  @IsString()
  @IsOptional()
  subtitleFr?: string | null;

  @IsString()
  @IsOptional()
  subtitleMg?: string | null;

  @IsString()
  @IsOptional()
  descriptionFr?: string | null;

  @IsString()
  @IsOptional()
  descriptionMg?: string | null;

  @IsString()
  @IsOptional()
  icon?: string | null;

  @IsString()
  @IsOptional()
  accentColor?: string | null;

  @IsString()
  @IsOptional()
  coverImageUrl?: string | null;

  @IsEnum(HeritageDisplayLayout)
  @IsOptional()
  defaultLayout?: HeritageDisplayLayout;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  orderIndex?: number;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class UpsertHeritageTranslationDto {
  @IsEnum(ContentLocale)
  @IsOptional()
  locale?: ContentLocale;

  @IsEnum(HeritageTranslationStatus)
  @IsOptional()
  status?: HeritageTranslationStatus = HeritageTranslationStatus.DRAFT;

  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsOptional()
  subtitle?: string | null;

  @IsString()
  @IsNotEmpty()
  summary!: string;

  @IsArray()
  @IsOptional()
  sections?: Record<string, unknown>[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  keyFacts?: string[];

  @IsString()
  @IsOptional()
  epistemicNote?: string | null;
}

export class SetHeritageTranslationStatusDto {
  @IsEnum(HeritageTranslationStatus)
  status!: HeritageTranslationStatus;
}

export class LinkEntrySourceInputDto {
  @IsString()
  @IsNotEmpty()
  sourceId!: string;

  @IsString()
  @IsOptional()
  citationDetail?: string;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  orderIndex?: number = 0;
}

export class CreateHeritageEntryDto {
  @IsString()
  @IsNotEmpty()
  slug!: string;

  @IsString()
  @IsNotEmpty()
  categoryId!: string;

  @IsEnum(HeritageEntryType)
  entryType!: HeritageEntryType;

  @IsEnum(EpistemicStatus)
  @IsOptional()
  epistemicStatus?: EpistemicStatus = EpistemicStatus.HISTORICAL_FACT;

  @IsString()
  @IsOptional()
  era?: string;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  startYear?: number | null;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  endYear?: number | null;

  @IsString()
  @IsOptional()
  displayPeriod?: string;

  @IsString()
  @IsOptional()
  regionId?: string | null;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  latitude?: number | null;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  longitude?: number | null;

  @IsString()
  @IsOptional()
  imageUrl?: string | null;

  @IsString()
  @IsOptional()
  imageUrlVerso?: string | null;

  @IsString()
  @IsOptional()
  imageCredit?: string | null;

  @IsString()
  @IsOptional()
  imageLicense?: string | null;

  @IsString()
  @IsOptional()
  audioUrl?: string | null;

  @IsString()
  @IsOptional()
  authorId?: string | null;

  @IsString()
  @IsOptional()
  linkedConteId?: string | null;

  @IsOptional()
  metadata?: Record<string, unknown>;

  @IsBoolean()
  @IsOptional()
  isFeatured?: boolean = false;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  orderIndex?: number = 0;

  @ValidateNested()
  @Type(() => UpsertHeritageTranslationDto)
  @IsOptional()
  translationFr?: UpsertHeritageTranslationDto;

  @ValidateNested()
  @Type(() => UpsertHeritageTranslationDto)
  @IsOptional()
  translationMg?: UpsertHeritageTranslationDto;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => LinkEntrySourceInputDto)
  @IsOptional()
  sources?: LinkEntrySourceInputDto[];
}

export class UpdateHeritageEntryDto {
  @IsString()
  @IsOptional()
  slug?: string;

  @IsString()
  @IsOptional()
  categoryId?: string;

  @IsEnum(HeritageEntryType)
  @IsOptional()
  entryType?: HeritageEntryType;

  @IsEnum(EpistemicStatus)
  @IsOptional()
  epistemicStatus?: EpistemicStatus;

  @IsString()
  @IsOptional()
  era?: string | null;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  startYear?: number | null;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  endYear?: number | null;

  @IsString()
  @IsOptional()
  displayPeriod?: string | null;

  @IsString()
  @IsOptional()
  regionId?: string | null;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  latitude?: number | null;

  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  longitude?: number | null;

  @IsString()
  @IsOptional()
  imageUrl?: string | null;

  @IsString()
  @IsOptional()
  imageUrlVerso?: string | null;

  @IsString()
  @IsOptional()
  imageCredit?: string | null;

  @IsString()
  @IsOptional()
  imageLicense?: string | null;

  @IsString()
  @IsOptional()
  audioUrl?: string | null;

  @IsString()
  @IsOptional()
  authorId?: string | null;

  @IsString()
  @IsOptional()
  linkedConteId?: string | null;

  @IsOptional()
  metadata?: Record<string, unknown>;

  @IsBoolean()
  @IsOptional()
  isFeatured?: boolean;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  orderIndex?: number;
}

export class CreateSourceDto {
  @IsString()
  @IsOptional()
  code?: string;

  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsNotEmpty()
  authorOrOrg!: string;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  publicationYear?: number;

  @IsEnum(SourceType)
  @IsOptional()
  sourceType?: SourceType = SourceType.ACADEMIC_PAPER;

  @IsEnum(SourceReliabilityTier)
  @IsOptional()
  reliabilityTier?: SourceReliabilityTier =
    SourceReliabilityTier.ACADEMIC_VERIFIED;

  @IsString()
  @IsOptional()
  url?: string;

  @IsString()
  @IsOptional()
  isbnOrRef?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}

export class UpdateSourceDto {
  @IsString()
  @IsOptional()
  code?: string | null;

  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  authorOrOrg?: string;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  publicationYear?: number | null;

  @IsEnum(SourceType)
  @IsOptional()
  sourceType?: SourceType;

  @IsEnum(SourceReliabilityTier)
  @IsOptional()
  reliabilityTier?: SourceReliabilityTier;

  @IsString()
  @IsOptional()
  url?: string | null;

  @IsString()
  @IsOptional()
  isbnOrRef?: string | null;

  @IsString()
  @IsOptional()
  notes?: string | null;
}

export class CreateHeritageRelationDto {
  @IsString()
  @IsNotEmpty()
  fromEntryId!: string;

  @IsString()
  @IsNotEmpty()
  toEntryId!: string;

  @IsEnum(HeritageRelationType)
  relationType!: HeritageRelationType;

  @IsString()
  @IsOptional()
  labelFr?: string;

  @IsString()
  @IsOptional()
  labelMg?: string;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  orderIndex?: number = 0;
}

export class LinkHeritageLearningDto {
  @IsString()
  @IsNotEmpty()
  lessonId!: string;

  @IsString()
  @IsOptional()
  noteFr?: string;

  @IsString()
  @IsOptional()
  noteMg?: string;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  orderIndex?: number = 0;
}
