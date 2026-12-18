import { Controller, Get, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { SearchService } from './search.service.js';

@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  search(
    @Query('q') q?: string,
    @Query('lang') lang?: string,
    @Query('types') types?: string,
    @Query('limit') limit?: number,
  ) {
    return this.searchService.searchAll({ q, lang, types, limit });
  }
}
