import { Module } from '@nestjs/common';
import { ResidenceChangesController } from './residence-changes.controller.js';
import { ResidenceChangesPolicy } from './residence-changes.policy.js';
import { ResidenceChangesRepository } from './residence-changes.repository.js';
import { ResidenceChangesService } from './residence-changes.service.js';

@Module({
  controllers: [ResidenceChangesController],
  providers: [
    ResidenceChangesService,
    ResidenceChangesRepository,
    ResidenceChangesPolicy,
  ],
})
export class ResidenceChangesModule {}
