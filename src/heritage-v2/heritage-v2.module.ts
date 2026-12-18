import { Module } from '@nestjs/common';
import { HeritageV2Service } from './heritage-v2.service.js';
import { HeritageV2Controller } from './heritage-v2.controller.js';
import { AdminHeritageV2Controller } from './admin-heritage-v2.controller.js';

@Module({
  controllers: [HeritageV2Controller, AdminHeritageV2Controller],
  providers: [HeritageV2Service],
  exports: [HeritageV2Service],
})
export class HeritageV2Module {}
