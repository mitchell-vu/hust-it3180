import { Module } from '@nestjs/common';
import { StaysController } from './stays.controller.js';
import { StayPolicy } from './stays.policy.js';
import { StaysRepository } from './stays.repository.js';
import { StaysService } from './stays.service.js';

@Module({
  controllers: [StaysController],
  providers: [StaysService, StaysRepository, StayPolicy],
})
export class StaysModule {}
