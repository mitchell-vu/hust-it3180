import { Module } from '@nestjs/common';
import { ApartmentPolicy } from '../apartments/apartments.policy.js';
import { ImportsController } from './imports.controller.js';
import { ImportsService } from './imports.service.js';

@Module({
  controllers: [ImportsController],
  providers: [ImportsService, ApartmentPolicy],
})
export class ImportsModule {}
