import { IsBoolean, IsObject, IsOptional } from 'class-validator';

export class UpdateInfoBannerConfigDto {
  @IsOptional()
  @IsBoolean({
    message: 'Le champ "globalEnabled" doit être un booléen.',
  })
  globalEnabled?: boolean;

  @IsOptional()
  @IsObject({
    message: 'Le champ "placements" doit être un dictionnaire clé/booléen.',
  })
  placements?: Record<string, boolean>;
}
