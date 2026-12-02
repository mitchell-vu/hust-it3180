import { Controller, Get, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ResidenceChangesPolicy } from './residence-changes.policy.js';
import {
  listResidenceChangesSchema,
  residenceChangeListSchema,
  type ListResidenceChanges,
} from './residence-changes.schemas.js';
import { ResidenceChangesService } from './residence-changes.service.js';

@ApiTags('Residence changes')
@ApiBearerAuth()
@Controller('residence-changes')
export class ResidenceChangesController {
  constructor(private readonly changes: ResidenceChangesService) {}

  @Get()
  @Can(ResidenceChangesPolicy, 'read')
  @ApiOperation({
    summary:
      'Danh sách thay đổi hồ sơ dân cư, mới nhất trước. Lọc theo kind + recordId để xem một hồ sơ; hộ khẩu gồm cả thay đổi của thành viên',
  })
  @ApiOkResponse({ standardSchema: residenceChangeListSchema })
  list(
    @Query({ schema: listResidenceChangesSchema }) query: ListResidenceChanges,
  ) {
    return this.changes.list(query);
  }
}
