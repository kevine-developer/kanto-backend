import { Global, Module } from '@nestjs/common';
import { ContentAccessControlService } from './content-access-control.service.js';
import { AccountStatusGuard } from '../guards/account-status.guard.js';
import { DomainSeparationMiddleware } from './domain-separation.middleware.js';
import { ActionRateLimiterService } from './action-rate-limiter.service.js';

@Global()
@Module({
  providers: [
    ContentAccessControlService,
    AccountStatusGuard,
    DomainSeparationMiddleware,
    ActionRateLimiterService,
  ],
  exports: [
    ContentAccessControlService,
    AccountStatusGuard,
    DomainSeparationMiddleware,
    ActionRateLimiterService,
  ],
})
export class SecurityModule {}
