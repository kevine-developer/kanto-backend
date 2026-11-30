import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsOptional,
} from 'class-validator';

export class UpdateLanguagePreferencesDto {
  @IsOptional()
  @IsIn(['fr', 'mg'], {
    message: "La langue de l'interface (uiLocale) doit être 'fr' ou 'mg'.",
  })
  uiLocale?: 'fr' | 'mg';

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1, {
    message:
      'Au moins une langue de contenu préférée doit rester sélectionnée.',
  })
  @ArrayUnique()
  @IsIn(['fr', 'mg'], {
    each: true,
    message: "Les langues de contenu autorisées sont 'fr' et 'mg' uniquement.",
  })
  preferredContentLanguages?: ('fr' | 'mg')[];
}
