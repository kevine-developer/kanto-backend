import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, Roles } from '../auth/index.js';
import { FombaService } from './fomba.service.js';
import {
  CreateFombaProtocolDto,
  FindFombaQueryDto,
  UpdateFombaProtocolDto,
} from './dto/fomba.dto.js';

@Controller('fomba')
export class FombaController {
  constructor(private readonly fombaService: FombaService) {}

  @Get('admin/all')
  @UseGuards(AuthGuard)
  @Roles(['ADMIN', 'admin'])
  findAllAdmin() {
    return this.fombaService.findAllAdmin();
  }

  @Post()
  @UseGuards(AuthGuard)
  @Roles(['ADMIN', 'admin'])
  create(@Body() dto: CreateFombaProtocolDto) {
    return this.fombaService.createAdmin(dto);
  }

  @Patch(':id')
  @UseGuards(AuthGuard)
  @Roles(['ADMIN', 'admin'])
  update(@Param('id') id: string, @Body() dto: UpdateFombaProtocolDto) {
    return this.fombaService.updateAdmin(id, dto);
  }

  @Delete(':id')
  @UseGuards(AuthGuard)
  @Roles(['ADMIN', 'admin'])
  remove(@Param('id') id: string) {
    return this.fombaService.removeAdmin(id);
  }

  @Get()
  findAll(@Query() query: FindFombaQueryDto) {
    return this.fombaService.findAllPublic(query);
  }

  @Get(':idOrSlug')
  findOne(@Param('idOrSlug') idOrSlug: string) {
    return this.fombaService.findOnePublic(idOrSlug);
  }

  @Post(':idOrSlug/view')
  @HttpCode(HttpStatus.OK)
  recordView(@Param('idOrSlug') idOrSlug: string) {
    return this.fombaService.recordView(idOrSlug);
  }
}
