import { Module } from '@nestjs/common';
import { ResidenceHistoryModule } from '../residence-history/residence-history.module.js';
import { HouseholdsController } from './households.controller.js';
import { HouseholdsRepository } from './households.repository.js';
import { HouseholdsService } from './households.service.js';

@Module({
  imports: [ResidenceHistoryModule],
  controllers: [HouseholdsController],
  providers: [HouseholdsService, HouseholdsRepository],
})
export class HouseholdsModule {}
