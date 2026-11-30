import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
} from 'class-validator';

export class UpdateAppUiLanguagesDto {
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsIn(['fr', 'mg'], {
    each: true,
    message: "Les langues d'interface autorisées sont 'fr' et 'mg'.",
  })
  enabledUiLocales?: ('fr' | 'mg')[];

  @IsOptional()
  @IsIn(['fr', 'mg'], {
    message: "La langue d'interface par défaut doit être 'fr' ou 'mg'.",
  })
  defaultUiLocale?: 'fr' | 'mg';

  // Champs rétrocompatibles
  @IsOptional()
  @IsBoolean()
  fr?: boolean;

  @IsOptional()
  @IsBoolean()
  mg?: boolean;

  @IsOptional()
  @IsIn(['fr', 'mg'], {
    message: "La langue d'interface par défaut doit être 'fr' ou 'mg'.",
  })
  defaultLanguage?: 'fr' | 'mg';
}
