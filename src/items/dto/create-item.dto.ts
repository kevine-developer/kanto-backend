import { IsOptional, IsString } from 'class-validator';

export class CreateDialectVariantDto {
  @IsString()
  dialectName!: string;

  @IsString()
  text!: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  regionId?: string;

  @IsOptional()
  @IsString()
  audioUrl?: string;
}

export class CreateItemDto {
  malagasy!: string;
  french!: string;
  meaning!: string;
  example?: string;
  phonetic?: string;
  origins?: string[];
  category?: 'PROVERBE' | 'EXPRESSION' | 'DICTON';
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD';
  isFeatured?: boolean;
  dialectVariants?: CreateDialectVariantDto[];
}
