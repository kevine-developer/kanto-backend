import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppThrottlerGuard } from './common/guards/app-throttler.guard.js';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DomainSeparationMiddleware } from './common/security/domain-separation.middleware.js';
import { AuthModule } from './auth/auth.module.js';
import { CitationsModule } from './citations/citations.module.js';
import { ContesModule } from './contes/contes.module.js';
import { ItemsModule } from './items/items.module.js';
import { KabaryModule } from './kabary/kabary.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ThemesModule } from './themes/themes.module.js';
import { AdminModule } from './admin/admin.module.js';
import { RedisModule } from './redis/redis.module.js';
import { TrueFalseModule } from './games/true-false/true-false.module.js';
import { WordPuzzleModule } from './games/word-puzzle/word-puzzle.module.js';
import { MissingWordModule } from './games/missing-word/missing-word.module.js';
import { DuelModule } from './games/duel/duel.module.js';
import { MultiplayerModule } from './games/multiplayer/multiplayer.module.js';
import { LocksModule } from './locks/locks.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { IntegrationsModule } from './integrations/integrations.module.js';
import { ProgressionModule } from './progression/progression.module.js';
import { UsersModule } from './users/users.module.js';
import { ContributionsModule } from './contributions/contributions.module.js';
import { PoesiesModule } from './poesies/poesies.module.js';
import { RecitationModule } from './recitations/recitations.module.js';
import { CivicModule } from './civic/civic.module.js';
import { LeaderboardModule } from './leaderboard/leaderboard.module.js';
import { RealtimeModule } from './realtime/realtime.module.js';
import { BadgesModule } from './badges/badges.module.js';
import { AstrologyModule } from './astrology/astrology.module.js';
import { AnnouncementsModule } from './announcements/announcements.module.js';
import { RiddleModule } from './games/riddle/riddle.module.js';
import { VintanaModule } from './vintana/vintana.module.js';
import { FriendsModule } from './friends/friends.module.js';
import { HistoryModule } from './history/history.module.js';
import { WelcomeSlidesModule } from './welcome-slides/welcome-slides.module.js';
import { MarketingBannersModule } from './marketing-banners/marketing-banners.module.js';
import { PagesModule } from './pages/pages.module.js';
import { UserQuizModule } from './user-quiz/user-quiz.module.js';
import { BetaTestersModule } from './beta-testers/beta-testers.module.js';
import { DeeplinkModule } from './deeplink/deeplink.module.js';
import { ModerationModule } from './modules/moderation/index.js';
import { RakiTenyModule } from './raki-teny/raki-teny.module.js';
import { ReferralModule } from './referral/referral.module.js';
import { EventsModule } from './events/events.module.js';
import { TicketsModule } from './tickets/tickets.module.js';
import { ContentWizardModule } from './games/content-wizard/content-wizard.module.js';
import { DailyChallengeModule } from './games/daily-challenge/daily-challenge.module.js';
import { PlayerChallengeModule } from './games/player-challenge/player-challenge.module.js';
import { AppVersionModule } from './app-version/app-version.module.js';
import { PartnersModule } from './partners/partners.module.js';
import { ReviewsModule } from './reviews/reviews.module.js';
import { SeoModule } from './seo/seo.module.js';
import { LearningModule } from './learning/learning.module.js';
import { SecurityModule } from './common/security/security.module.js';
import { AiStudioModule } from './ai-studio/ai-studio.module.js';
import { MobileOAuthModule } from './mobile-oauth/mobile-oauth.module.js';
import { HeritageV2Module } from './heritage-v2/heritage-v2.module.js';
import { SearchModule } from './search/search.module.js';
import { CollectionsModule } from './collections/collections.module.js';
import { FombaModule } from './fomba/fomba.module.js';
import { AccountStatusGuard } from './common/guards/account-status.guard.js';
import { AppClientKeyGuard } from './common/guards/app-client-key.guard.js';

@Module({
  imports: [
    // Rate limiting multi-paliers : régularisation des flux concurrents et protection anti-burst
    ThrottlerModule.forRoot([
      {
        name: 'burst',
        ttl: 1000, // 1 seconde
        limit: 20, // max 20 requêtes par seconde par tracker (protection anti-burst)
      },
      {
        name: 'default',
        ttl: 60000, // 1 minute
        limit: 120, // max 120 requêtes par minute par tracker (soit 2 req/s en moyenne)
      },
    ]),
    // Planification des tâches récurrentes (cron jobs)
    ScheduleModule.forRoot(),
    PrismaModule,
    RedisModule,
    IntegrationsModule,
    AuthModule,
    ThemesModule,
    ItemsModule,
    CitationsModule,
    ContesModule,
    KabaryModule,
    AdminModule,
    TrueFalseModule,
    WordPuzzleModule,
    MissingWordModule,
    DuelModule,
    MultiplayerModule,
    LocksModule,
    NotificationsModule,
    ProgressionModule,
    UsersModule,
    ContributionsModule,
    PoesiesModule,
    RecitationModule,
    CivicModule,
    LeaderboardModule,
    RealtimeModule,
    BadgesModule,
    AstrologyModule,
    AnnouncementsModule,
    RiddleModule,
    VintanaModule,
    FriendsModule,
    HistoryModule,
    WelcomeSlidesModule,
    MarketingBannersModule,
    PagesModule,
    UserQuizModule,
    BetaTestersModule,
    DeeplinkModule,
    ModerationModule,
    RakiTenyModule,
    ReferralModule,
    EventsModule,
    TicketsModule,
    ContentWizardModule,
    DailyChallengeModule,
    PlayerChallengeModule,
    AppVersionModule,
    PartnersModule,
    ReviewsModule,
    SeoModule,
    LearningModule,
    SecurityModule,
    AiStudioModule,
    MobileOAuthModule,
    HeritageV2Module,
    SearchModule,
    CollectionsModule,
    FombaModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // Applique ThrottlerGuard globalement sur toutes les routes
    {
      provide: APP_GUARD,
      useClass: AppThrottlerGuard,
    },
    // Défense en profondeur : vérifie X-App-Key sur les routes API non exemptées (si configuré)
    {
      provide: APP_GUARD,
      useClass: AppClientKeyGuard,
    },
    // Guard de sécurité globale : validation des statuts de compte (actif, suspendu, banni)
    {
      provide: APP_GUARD,
      useClass: AccountStatusGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(DomainSeparationMiddleware).forRoutes('*');
  }
}
