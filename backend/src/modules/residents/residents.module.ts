import { Module } from '@nestjs/common';
import { ResidenceHistoryModule } from '../residence-history/residence-history.module.js';
import { ResidentsController } from './residents.controller.js';
import { ResidentsRepository } from './residents.repository.js';
import { ResidentsService } from './residents.service.js';

@Module({
  imports: [ResidenceHistoryModule],
  controllers: [ResidentsController],
  providers: [ResidentsService, ResidentsRepository],
})
export class ResidentsModule {}
