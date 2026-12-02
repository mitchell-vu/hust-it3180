import { Module } from '@nestjs/common';
import { ResidenceHistoryModule } from '../residence-history/residence-history.module.js';
import { ApartmentsController } from './apartments.controller.js';
import { ApartmentPolicy } from './apartments.policy.js';
import { ApartmentsRepository } from './apartments.repository.js';
import { ApartmentsService } from './apartments.service.js';

@Module({
  imports: [ResidenceHistoryModule],
  controllers: [ApartmentsController],
  providers: [ApartmentsService, ApartmentsRepository, ApartmentPolicy],
})
export class ApartmentsModule {}
