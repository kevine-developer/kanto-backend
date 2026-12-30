import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, Session, type UserSession } from '../../auth/index.js';
import { MissingWordService } from './missing-word.service.js';
import { CompleteMissingWordLevelDto } from './dto/missing-word.dto.js';

@Controller('games/missing-word')
export class MissingWordController {
  constructor(private readonly missingWordService: MissingWordService) {}

  @Get('levels')
  getLevels() {
    return this.missingWordService.getPublicLevels();
  }

  @Get('levels/:levelNumber')
  getLevelQuestions(@Param('levelNumber', ParseIntPipe) levelNumber: number) {
    return this.missingWordService.getLevelQuestions(levelNumber);
  }

  /**
   * Valide et crédite la fin d'un niveau côté serveur (vérification DB des mots officiels + anti-farming).
   */
  @Post('complete')
  @UseGuards(AuthGuard)
  completeLevel(
    @Body() dto: CompleteMissingWordLevelDto,
    @Session() session: UserSession,
  ) {
    return this.missingWordService.completeLevel(session.user.id, dto);
  }
}
