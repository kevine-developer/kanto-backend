import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class UpdateNotificationTemplateDto {
  @IsBoolean()
  @IsOptional()
  enabled?: boolean;

  @IsString()
  @IsOptional()
  titleMg?: string;

  @IsString()
  @IsOptional()
  titleFr?: string;

  @IsString()
  @IsOptional()
  messageMg?: string;

  @IsString()
  @IsOptional()
  messageFr?: string;

  @IsString()
  @IsOptional()
  badgeText?: string;

  @IsString()
  @IsOptional()
  targetRoute?: string;
}

export class TestCatalogNotificationDto {
  @IsString()
  @IsOptional()
  targetToken?: string;
}
