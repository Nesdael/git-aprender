import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { ProgressController } from './progress.controller.js';
import { ProgressService } from './progress.service.js';

@Module({ imports: [UsersModule], controllers: [ProgressController], providers: [ProgressService] })
export class ProgressModule {}
