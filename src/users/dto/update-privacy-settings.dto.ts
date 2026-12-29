import { IsBoolean, IsOptional } from 'class-validator';

export class UpdatePrivacySettingsDto {
  @IsOptional()
  @IsBoolean({
    message: 'showInLeaderboard doit être un booléen.',
  })
  showInLeaderboard?: boolean;

  @IsOptional()
  @IsBoolean({
    message: 'isProfileDiscoverable doit être un booléen.',
  })
  isProfileDiscoverable?: boolean;

  @IsOptional()
  @IsBoolean({
    message: 'allowFriendRequests doit être un booléen.',
  })
  allowFriendRequests?: boolean;

  @IsOptional()
  @IsBoolean({
    message: 'showStreakPublicly doit être un booléen.',
  })
  showStreakPublicly?: boolean;
}
