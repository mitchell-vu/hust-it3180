import { Module } from '@nestjs/common';
import { ConsoleMailService, MailService } from './mail.service.js';

@Module({
  providers: [{ provide: MailService, useClass: ConsoleMailService }],
  exports: [MailService],
})
export class MailModule {}
