import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import {
  EventCategory,
  EventLocationScope,
  EventParticipationType,
  EventRewardType,
  EventStatus,
  TicketEntryMode,
} from '../../../generated/prisma/client.js';

export class CreateEventRewardDto {
  @IsEnum(EventRewardType, { message: 'Type de récompense invalide' })
  rewardType: EventRewardType;

  @IsOptional()
  @IsString()
  titleMg?: string;

  @IsOptional()
  @IsString()
  titleFr?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  amount?: number;

  @IsOptional()
  @IsString()
  badgeId?: string;

  @IsOptional()
  @IsString()
  lotDescription?: string;

  @IsOptional()
  @IsString()
  criteria?: string; // "top_1", "top_3", "completion", "score_above_80"

  @IsOptional()
  @IsNumber()
  @Min(1)
  maxWinners?: number;
}

export class CreateEventDto {
  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsString()
  titleMg?: string;

  @IsOptional()
  @IsString()
  titleFr?: string;

  @IsOptional()
  @IsString()
  descriptionMg?: string;

  @IsOptional()
  @IsString()
  descriptionFr?: string;

  @IsOptional()
  @IsString()
  shortDescMg?: string;

  @IsOptional()
  @IsString()
  shortDescFr?: string;

  @IsOptional()
  @IsEnum(EventCategory, { message: 'Catégorie d’événement invalide' })
  category?: EventCategory;

  @IsOptional()
  @IsEnum(EventParticipationType, { message: 'Type de participation invalide' })
  participationType?: EventParticipationType;

  @IsOptional()
  @IsString()
  minTier?: string; // "FREE", "PREMIUM", "VIP"

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsString()
  bannerUrl?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsEnum(EventLocationScope, { message: 'Zone de localisation invalide' })
  locationScope?: EventLocationScope;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsBoolean()
  isOnline?: boolean;

  @IsOptional()
  @IsString()
  externalUrl?: string;

  @IsNotEmpty({ message: 'Date de début obligatoire' })
  startDate: string | Date;

  @IsNotEmpty({ message: 'Date de fin obligatoire' })
  endDate: string | Date;

  @IsOptional()
  registrationDeadline?: string | Date;

  @IsOptional()
  @IsNumber()
  @Min(1)
  maxParticipants?: number;

  @IsOptional()
  @IsBoolean()
  enableWaitlist?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(1)
  waitlistCapacity?: number;

  @IsOptional()
  @IsBoolean()
  isPaid?: boolean;

  @IsOptional()
  @IsBoolean()
  ticketingEnabled?: boolean;

  @IsOptional()
  @IsEnum(TicketEntryMode, { message: 'Mode d’entrée du billet invalide' })
  ticketEntryMode?: TicketEntryMode;

  @IsOptional()
  @IsNumber()
  @Min(1)
  ticketMaxEntries?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  ticketPrice?: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @IsOptional()
  @IsString()
  rulesMg?: string;

  @IsOptional()
  @IsString()
  rulesFr?: string;

  @IsOptional()
  metadata?: any;

  @IsOptional()
  rewards?: CreateEventRewardDto[];
}

export class UpdateEventDto {
  @IsOptional()
  @IsString()
  titleMg?: string;

  @IsOptional()
  @IsString()
  titleFr?: string;

  @IsOptional()
  @IsString()
  descriptionMg?: string;

  @IsOptional()
  @IsString()
  descriptionFr?: string;

  @IsOptional()
  @IsString()
  shortDescMg?: string;

  @IsOptional()
  @IsString()
  shortDescFr?: string;

  @IsOptional()
  @IsEnum(EventCategory)
  category?: EventCategory;

  @IsOptional()
  @IsEnum(EventParticipationType)
  participationType?: EventParticipationType;

  @IsOptional()
  @IsString()
  minTier?: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsString()
  bannerUrl?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsEnum(EventLocationScope, { message: 'Zone de localisation invalide' })
  locationScope?: EventLocationScope;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsBoolean()
  isOnline?: boolean;

  @IsOptional()
  @IsString()
  externalUrl?: string;

  @IsOptional()
  startDate?: string | Date;

  @IsOptional()
  endDate?: string | Date;

  @IsOptional()
  registrationDeadline?: string | Date;

  @IsOptional()
  @IsNumber()
  @Min(1)
  maxParticipants?: number;

  @IsOptional()
  @IsBoolean()
  enableWaitlist?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(1)
  waitlistCapacity?: number;

  @IsOptional()
  @IsBoolean()
  isPaid?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  ticketPrice?: number;

  @IsOptional()
  @IsString()
  currency?: string;

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @IsOptional()
  @IsString()
  rulesMg?: string;

  @IsOptional()
  @IsString()
  rulesFr?: string;

  @IsOptional()
  metadata?: any;
}

export class UpdateEventStatusDto {
  @IsNotEmpty({ message: 'Nouveau statut obligatoire' })
  @IsEnum(EventStatus, { message: 'Statut d’événement invalide' })
  status: EventStatus;

  @IsOptional()
  @IsString()
  cancelledReason?: string;
}

export class EventQueryDto {
  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  timeFilter?: string; // 'upcoming' | 'ongoing' | 'past' | 'completed' | 'all'

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  locationScope?: string; // 'ALL' | 'MADAGASCAR' | 'DIASPORA' | 'ONLINE' | 'HYBRID'

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsBoolean()
  featured?: boolean;

  @IsOptional()
  @IsBoolean()
  myEvents?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(1)
  page?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(50)
  limit?: number;
}

export class SubmitEventProgressDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  score?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  progressPercent?: number;

  @IsOptional()
  metadata?: any;
}

export class DistributeRewardsDto {
  @IsOptional()
  @IsString()
  rewardId?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  topN?: number;
}

export class AdminCancelParticipationDto {
  @IsNotEmpty({ message: 'Le motif d’annulation est obligatoire' })
  @IsString()
  reason: string;

  @IsOptional()
  @IsString()
  internalNotes?: string;

  @IsOptional()
  @IsBoolean()
  notifyUser?: boolean;
}

export class UploadEventCoverDto {
  @IsNotEmpty({ message: 'Données image base64 obligatoires' })
  @IsString()
  base64Data: string;

  @IsOptional()
  @IsString()
  originalName?: string;
}
