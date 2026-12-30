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
import { WordPuzzleService } from './word-puzzle.service.js';
import { CompleteWordPuzzleLevelDto } from './dto/word-puzzle.dto.js';

@Controller('games/word-puzzle')
export class WordPuzzleController {
  constructor(private readonly wordPuzzleService: WordPuzzleService) {}

  /**
   * Liste des niveaux disponibles avec le nombre de phrases et seuil 50%.
   */
  @Get('levels')
  getLevels() {
    return this.wordPuzzleService.getPublicLevels();
  }

  /**
   * Récupère les 10 phrases du niveau demandé pour démarrer la session de jeu.
   */
  @Get('levels/:levelNumber')
  getLevelSentences(@Param('levelNumber', ParseIntPipe) levelNumber: number) {
    return this.wordPuzzleService.getLevelSentences(levelNumber);
  }

  /**
   * Valide et crédite la fin d'un niveau côté serveur (vérification DB des phrases officielles + anti-farming).
   */
  @Post('complete')
  @UseGuards(AuthGuard)
  completeLevel(
    @Body() dto: CompleteWordPuzzleLevelDto,
    @Session() session: UserSession,
  ) {
    return this.wordPuzzleService.completeLevel(session.user.id, dto);
  }
}
