import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { uuidParamSchema } from '../../common/validation/validation.js';
import { ResidencePolicy } from '../residence-history/residence.policy.js';
import type { AuthUser } from '../users/users.types.js';
import {
  type CreateResident,
  createResidentSchema,
  type ListResidentsQuery,
  listResidentsQuerySchema,
  residentListResponseSchema,
  residentResponseSchema,
  type UpdateResident,
  updateResidentSchema,
} from './residents.schemas.js';
import { ResidentsService } from './residents.service.js';

@ApiTags('Residents')
@ApiBearerAuth()
@Controller('residents')
export class ResidentsController {
  constructor(private readonly residents: ResidentsService) {}

  @Get()
  @Can(ResidencePolicy, 'read')
  @ApiOperation({
    summary:
      'Danh sách nhân khẩu (tìm không dấu theo tên/CCCD/SĐT, lọc theo hộ khẩu, trạng thái)',
  })
  @ApiOkResponse({ standardSchema: residentListResponseSchema })
  list(@Query({ schema: listResidentsQuerySchema }) query: ListResidentsQuery) {
    return this.residents.list(query);
  }

  @Get(':id')
  @Can(ResidencePolicy, 'read')
  @ApiOperation({ summary: 'Chi tiết nhân khẩu' })
  @ApiOkResponse({ standardSchema: residentResponseSchema })
  findOne(@Param('id', { schema: uuidParamSchema }) id: string) {
    return this.residents.findOne(id);
  }

  @Post()
  @Can(ResidencePolicy, 'manage')
  @ApiOperation({
    summary: 'Thêm nhân khẩu vào một hộ (CCCD không được trùng)',
  })
  @ApiCreatedResponse({ standardSchema: residentResponseSchema })
  create(
    @CurrentUser() actor: AuthUser,
    @Body({ schema: createResidentSchema }) body: CreateResident,
  ) {
    return this.residents.create(actor, body);
  }

  @Patch(':id')
  @Can(ResidencePolicy, 'manage')
  @ApiOperation({
    summary:
      'Sửa nhân khẩu; chủ hộ không được chuyển hộ / đổi trạng thái khi chưa đổi chủ hộ',
  })
  @ApiOkResponse({ standardSchema: residentResponseSchema })
  update(
    @CurrentUser() actor: AuthUser,
    @Param('id', { schema: uuidParamSchema }) id: string,
    @Body({ schema: updateResidentSchema }) body: UpdateResident,
  ) {
    return this.residents.update(actor, id, body);
  }

  @Delete(':id')
  @Can(ResidencePolicy, 'manage')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary:
      'Xoá nhân khẩu (409 nếu đang là chủ hộ hoặc còn đăng ký tạm trú / tạm vắng)',
  })
  @ApiNoContentResponse()
  async remove(
    @CurrentUser() actor: AuthUser,
    @Param('id', { schema: uuidParamSchema }) id: string,
  ) {
    await this.residents.remove(actor, id);
  }
}
