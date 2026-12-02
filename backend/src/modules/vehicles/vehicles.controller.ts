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
import type { AuthUser } from '../users/users.types.js';
import {
  type CreateVehicle,
  createVehicleSchema,
  type ListVehiclesQuery,
  listVehiclesQuerySchema,
  vehicleListResponseSchema,
  vehicleResponseSchema,
  type UpdateVehicle,
  updateVehicleSchema,
} from './vehicles.schemas.js';
import { VehiclesService } from './vehicles.service.js';
import { VehiclePolicy } from './vehicles.policy.js';

@ApiTags('Vehicles')
@ApiBearerAuth()
@Controller('vehicles')
export class VehiclesController {
  constructor(private readonly vehicles: VehiclesService) {}

  @Get()
  @Can(VehiclePolicy, 'read')
  @ApiOperation({
    summary:
      'Danh sách phương tiện (tìm theo biển số / chủ xe, lọc theo căn hộ, loại, đang gửi)',
  })
  @ApiOkResponse({ standardSchema: vehicleListResponseSchema })
  list(@Query({ schema: listVehiclesQuerySchema }) query: ListVehiclesQuery) {
    return this.vehicles.list(query);
  }

  @Get(':id')
  @Can(VehiclePolicy, 'read')
  @ApiOperation({ summary: 'Chi tiết phương tiện' })
  @ApiOkResponse({ standardSchema: vehicleResponseSchema })
  findOne(@Param('id', { schema: uuidParamSchema }) id: string) {
    return this.vehicles.findOne(id);
  }

  @Post()
  @Can(VehiclePolicy, 'manage')
  @ApiOperation({
    summary:
      'Đăng ký phương tiện gửi theo căn hộ (biển số không được đang gửi ở đăng ký khác)',
  })
  @ApiCreatedResponse({ standardSchema: vehicleResponseSchema })
  create(
    @CurrentUser() actor: AuthUser,
    @Body({ schema: createVehicleSchema }) body: CreateVehicle,
  ) {
    return this.vehicles.create(body, actor.id);
  }

  @Patch(':id')
  @Can(VehiclePolicy, 'manage')
  @ApiOperation({
    summary: 'Sửa phương tiện; ngừng gửi thì nhập ngày ngừng gửi thay vì xoá',
  })
  @ApiOkResponse({ standardSchema: vehicleResponseSchema })
  update(
    @CurrentUser() actor: AuthUser,
    @Param('id', { schema: uuidParamSchema }) id: string,
    @Body({ schema: updateVehicleSchema }) body: UpdateVehicle,
  ) {
    return this.vehicles.update(id, body, actor.id);
  }

  @Delete(':id')
  @Can(VehiclePolicy, 'manage')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary:
      'Xoá phương tiện (nên nhập ngày ngừng gửi để giữ lịch sử tính phí)',
  })
  @ApiNoContentResponse()
  async remove(
    @CurrentUser() actor: AuthUser,
    @Param('id', { schema: uuidParamSchema }) id: string,
  ) {
    await this.vehicles.remove(id, actor.id);
  }
}
