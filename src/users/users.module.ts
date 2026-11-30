import { Module } from '@nestjs/common';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { LocksModule } from '../locks/locks.module.js';

@Module({
  imports: [NotificationsModule, LocksModule],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
