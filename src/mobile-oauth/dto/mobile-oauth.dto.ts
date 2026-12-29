import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class MobileOAuthLoginDto {
  @IsString()
  @MinLength(10)
  txToken!: string;

  @IsEmail({}, { message: 'Veuillez saisir une adresse e-mail valide.' })
  email!: string;

  @IsString()
  @MinLength(1, { message: 'Le mot de passe est obligatoire.' })
  @MaxLength(256)
  password!: string;
}

export class MobileOAuthRegisterDto {
  @IsString()
  @MinLength(10)
  txToken!: string;

  @IsString()
  @MinLength(2, {
    message: 'Le nom complet doit contenir au moins 2 caractères.',
  })
  @MaxLength(120)
  name!: string;

  @IsEmail({}, { message: 'Veuillez saisir une adresse e-mail valide.' })
  email!: string;

  @IsString()
  @MinLength(8, {
    message: 'Le mot de passe doit contenir au moins 8 caractères.',
  })
  @MaxLength(256)
  password!: string;

  /** @deprecated Conservé uniquement pour rétrocompatibilité avec les anciennes versions mobiles ; ignoré à l'inscription. */
  @IsOptional()
  @IsString()
  @MaxLength(32)
  referralCode?: string;

  @IsBoolean({ message: "L'acceptation des conditions est requise." })
  acceptedTerms!: boolean;
}

export class MobileOAuthForgotPasswordDto {
  @IsString()
  @MinLength(10)
  txToken!: string;

  @IsEmail({}, { message: 'Veuillez saisir une adresse e-mail valide.' })
  email!: string;
}

export class MobileOAuthResendVerificationDto {
  @IsString()
  @MinLength(10)
  txToken!: string;

  @IsEmail({}, { message: 'Veuillez saisir une adresse e-mail valide.' })
  email!: string;
}

export class MobileOAuthTokenDto {
  @IsString()
  @IsIn(['authorization_code', 'refresh_token'])
  grant_type!: 'authorization_code' | 'refresh_token';

  @IsString()
  @MinLength(2)
  @MaxLength(64)
  client_id!: string;

  @IsOptional()
  @IsString()
  @MaxLength(256)
  code?: string;

  @IsOptional()
  @IsString()
  @MaxLength(256)
  code_verifier?: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  redirect_uri?: string;

  @IsOptional()
  @IsString()
  @MaxLength(256)
  refresh_token?: string;
}

export class MobileOAuthRevokeDto {
  @IsOptional()
  @IsString()
  @MaxLength(256)
  refresh_token?: string;

  @IsOptional()
  @IsString()
  @MaxLength(256)
  token?: string;
}
