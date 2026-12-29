import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module.js';
import { ProgressModule } from './modules/progress/progress.module.js';
import { RankingModule } from './modules/ranking/ranking.module.js';
import { UsersModule } from './modules/users/users.module.js';

@Module({ imports: [DatabaseModule, UsersModule, ProgressModule, RankingModule] })
export class AppModule {}
