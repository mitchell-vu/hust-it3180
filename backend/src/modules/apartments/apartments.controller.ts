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
import type { AuthUser } from '../users/users.types.js';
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
import { ApartmentPolicy } from './apartments.policy.js';
import {
  apartmentListResponseSchema,
  apartmentResponseSchema,
  type CreateApartment,
  createApartmentSchema,
  type ListApartmentsQuery,
  listApartmentsQuerySchema,
  type UpdateApartment,
  updateApartmentSchema,
} from './apartments.schemas.js';
import { ApartmentsService } from './apartments.service.js';

@ApiTags('Apartments')
@ApiBearerAuth()
@Controller('apartments')
export class ApartmentsController {
  constructor(private readonly apartments: ApartmentsService) {}

  @Get()
  @Can(ApartmentPolicy, 'read')
  @ApiOperation({
    summary:
      'Danh sách căn hộ: tìm kiếm, lọc theo tình trạng/tầng, sắp xếp, phân trang',
  })
  @ApiOkResponse({ standardSchema: apartmentListResponseSchema })
  list(
    @Query({ schema: listApartmentsQuerySchema }) query: ListApartmentsQuery,
  ) {
    return this.apartments.list(query);
  }

  @Get(':id')
  @Can(ApartmentPolicy, 'read')
  @ApiOperation({ summary: 'Chi tiết căn hộ' })
  @ApiOkResponse({ standardSchema: apartmentResponseSchema })
  findOne(@Param('id', { schema: uuidParamSchema }) id: string) {
    return this.apartments.findOne(id);
  }

  @Post()
  @Can(ApartmentPolicy, 'manage')
  @ApiOperation({ summary: 'Thêm căn hộ (mã căn không được trùng)' })
  @ApiCreatedResponse({ standardSchema: apartmentResponseSchema })
  create(
    @Body({ schema: createApartmentSchema }) body: CreateApartment,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.apartments.create(body, actor.id);
  }

  @Patch(':id')
  @Can(ApartmentPolicy, 'manage')
  @ApiOperation({ summary: 'Sửa căn hộ (gửi trường nào sửa trường đó)' })
  @ApiOkResponse({ standardSchema: apartmentResponseSchema })
  update(
    @Param('id', { schema: uuidParamSchema }) id: string,
    @Body({ schema: updateApartmentSchema }) body: UpdateApartment,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.apartments.update(id, body, actor.id);
  }

  @Delete(':id')
  @Can(ApartmentPolicy, 'manage')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xoá căn hộ' })
  @ApiNoContentResponse()
  async remove(
    @Param('id', { schema: uuidParamSchema }) id: string,
    @CurrentUser() actor: AuthUser,
  ) {
    await this.apartments.remove(id, actor.id);
  }
}
