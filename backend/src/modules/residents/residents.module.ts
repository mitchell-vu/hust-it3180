import { Module } from '@nestjs/common';
import { ResidentsController } from './residents.controller.js';
import { ResidentPolicy } from './residents.policy.js';
import { ResidentsRepository } from './residents.repository.js';
import { ResidentsService } from './residents.service.js';

@Module({
  controllers: [ResidentsController],
  providers: [ResidentsService, ResidentsRepository, ResidentPolicy],
})
export class ResidentsModule {}
