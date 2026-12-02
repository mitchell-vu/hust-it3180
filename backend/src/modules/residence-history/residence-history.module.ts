import { Module } from '@nestjs/common';
import { ResidenceHistoryController } from './residence-history.controller.js';
import { ResidenceHistoryService } from './residence-history.service.js';
import { ResidencePolicy } from './residence.policy.js';

/** Lịch sử thay đổi + quyền chung của cụm dân cư. Các module căn hộ, hộ khẩu, nhân khẩu, tạm trú import module này. */
@Module({
  controllers: [ResidenceHistoryController],
  providers: [ResidenceHistoryService, ResidencePolicy],
  exports: [ResidenceHistoryService],
})
export class ResidenceHistoryModule {}
