import { Module } from '@nestjs/common';
import { FombaController } from './fomba.controller.js';
import { FombaService } from './fomba.service.js';

@Module({
  controllers: [FombaController],
  providers: [FombaService],
  exports: [FombaService],
})
export class FombaModule {}
