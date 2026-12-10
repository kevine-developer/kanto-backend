import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { ReferralModule } from '../referral/referral.module.js';
import { MobileOAuthController } from './mobile-oauth.controller.js';
import { MobileOAuthService } from './mobile-oauth.service.js';

@Module({
  imports: [PrismaModule, ReferralModule],
  controllers: [MobileOAuthController],
  providers: [MobileOAuthService],
  exports: [MobileOAuthService],
})
export class MobileOAuthModule {}
