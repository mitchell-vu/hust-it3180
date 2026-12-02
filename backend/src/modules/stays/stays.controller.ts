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
  type CreateStay,
  createStaySchema,
  type ListStaysQuery,
  listStaysQuerySchema,
  stayListResponseSchema,
  stayResponseSchema,
  type UpdateStay,
  updateStaySchema,
} from './stays.schemas.js';
import { StaysService } from './stays.service.js';

@ApiTags('Stays')
@ApiBearerAuth()
@Controller('stays')
export class StaysController {
  constructor(private readonly stays: StaysService) {}

  @Get()
  @Can(ResidencePolicy, 'read')
  @ApiOperation({
    summary:
      'Danh sách đăng ký tạm trú / tạm vắng (lọc theo loại, nhân khẩu, ngày còn hiệu lực)',
  })
  @ApiOkResponse({ standardSchema: stayListResponseSchema })
  list(@Query({ schema: listStaysQuerySchema }) query: ListStaysQuery) {
    return this.stays.list(query);
  }

  @Get(':id')
  @Can(ResidencePolicy, 'read')
  @ApiOperation({ summary: 'Chi tiết đăng ký tạm trú / tạm vắng' })
  @ApiOkResponse({ standardSchema: stayResponseSchema })
  findOne(@Param('id', { schema: uuidParamSchema }) id: string) {
    return this.stays.findOne(id);
  }

  @Post()
  @Can(ResidencePolicy, 'manage')
  @ApiOperation({
    summary:
      'Đăng ký tạm trú / tạm vắng (tạm trú có thể là người ngoài: guestName). Không chồng ngày với đăng ký khác của cùng nhân khẩu',
  })
  @ApiCreatedResponse({ standardSchema: stayResponseSchema })
  create(
    @CurrentUser() actor: AuthUser,
    @Body({ schema: createStaySchema }) body: CreateStay,
  ) {
    return this.stays.create(actor, body);
  }

  @Patch(':id')
  @Can(ResidencePolicy, 'manage')
  @ApiOperation({
    summary:
      'Sửa đăng ký (gửi trường nào sửa trường đó; quy tắc kiểm tra trên dữ liệu sau khi sửa)',
  })
  @ApiOkResponse({ standardSchema: stayResponseSchema })
  update(
    @CurrentUser() actor: AuthUser,
    @Param('id', { schema: uuidParamSchema }) id: string,
    @Body({ schema: updateStaySchema }) body: UpdateStay,
  ) {
    return this.stays.update(actor, id, body);
  }

  @Delete(':id')
  @Can(ResidencePolicy, 'manage')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xoá đăng ký tạm trú / tạm vắng' })
  @ApiNoContentResponse()
  async remove(
    @CurrentUser() actor: AuthUser,
    @Param('id', { schema: uuidParamSchema }) id: string,
  ) {
    await this.stays.remove(actor, id);
  }
}
