import { Module } from '@nestjs/common';
import { FeesController } from './fees.controller.js';
import { FeePolicy } from './fees.policy.js';
import { FeesRepository } from './fees.repository.js';
import { FeesService } from './fees.service.js';
import { ParkingRatesController } from './parking-rates.controller.js';

@Module({
  controllers: [FeesController, ParkingRatesController],
  providers: [FeesService, FeesRepository, FeePolicy],
})
export class FeesModule {}
