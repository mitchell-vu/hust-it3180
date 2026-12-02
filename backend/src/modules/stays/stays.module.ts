import { Module } from '@nestjs/common';
import { ResidenceHistoryModule } from '../residence-history/residence-history.module.js';
import { StaysController } from './stays.controller.js';
import { StaysRepository } from './stays.repository.js';
import { StaysService } from './stays.service.js';

@Module({
  imports: [ResidenceHistoryModule],
  controllers: [StaysController],
  providers: [StaysService, StaysRepository],
})
export class StaysModule {}
