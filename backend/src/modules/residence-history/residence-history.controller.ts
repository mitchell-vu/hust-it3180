import { Controller, Get, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ResidenceHistoryService } from './residence-history.service.js';
import {
  type ListResidenceHistoryQuery,
  listResidenceHistoryQuerySchema,
  residenceHistoryListSchema,
} from './residence-history.schemas.js';
import { ResidencePolicy } from './residence.policy.js';

@ApiTags('Residence history')
@ApiBearerAuth()
@Controller('residence-history')
export class ResidenceHistoryController {
  constructor(private readonly history: ResidenceHistoryService) {}

  @Get()
  @Can(ResidencePolicy, 'read')
  @ApiOperation({
    summary:
      'Lịch sử thay đổi của một hồ sơ (kind + recordId), mới nhất trước. Hộ khẩu gồm cả thay đổi của thành viên',
  })
  @ApiOkResponse({ standardSchema: residenceHistoryListSchema })
  list(
    @Query({ schema: listResidenceHistoryQuerySchema })
    query: ListResidenceHistoryQuery,
  ) {
    return this.history.listForRecord(query);
  }
}
