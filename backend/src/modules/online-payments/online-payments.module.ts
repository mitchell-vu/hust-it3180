import { Module } from '@nestjs/common';
import { FeePolicy } from '../fees/fees.policy.js';
import { OnlinePaymentsController } from './online-payments.controller.js';
import { OnlinePaymentsService } from './online-payments.service.js';

@Module({
  controllers: [OnlinePaymentsController],
  providers: [OnlinePaymentsService, FeePolicy],
})
export class OnlinePaymentsModule {}
