import { Controller, Get } from '@nestjs/common';
import { RankingService } from './ranking.service.js';

@Controller('ranking')
export class RankingController {
  constructor(private readonly ranking: RankingService) {}

  @Get()
  mejores() {
    return this.ranking.mejores();
  }
}
