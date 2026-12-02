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
  type CreateHousehold,
  createHouseholdSchema,
  householdListResponseSchema,
  householdResponseSchema,
  type ListHouseholdsQuery,
  listHouseholdsQuerySchema,
  type UpdateHousehold,
  updateHouseholdSchema,
} from './households.schemas.js';
import { HouseholdsService } from './households.service.js';

@ApiTags('Households')
@ApiBearerAuth()
@Controller('households')
export class HouseholdsController {
  constructor(private readonly households: HouseholdsService) {}

  @Get()
  @Can(ResidencePolicy, 'read')
  @ApiOperation({
    summary:
      'Danh sách hộ khẩu (tìm theo mã, lọc theo căn hộ), kèm mã căn, chủ hộ, số thành viên đang cư trú',
  })
  @ApiOkResponse({ standardSchema: householdListResponseSchema })
  list(
    @Query({ schema: listHouseholdsQuerySchema }) query: ListHouseholdsQuery,
  ) {
    return this.households.list(query);
  }

  @Get(':id')
  @Can(ResidencePolicy, 'read')
  @ApiOperation({ summary: 'Chi tiết hộ khẩu' })
  @ApiOkResponse({ standardSchema: householdResponseSchema })
  findOne(@Param('id', { schema: uuidParamSchema }) id: string) {
    return this.households.findOne(id);
  }

  @Post()
  @Can(ResidencePolicy, 'manage')
  @ApiOperation({
    summary: 'Thêm hộ khẩu (chưa có thành viên nên chưa có chủ hộ)',
  })
  @ApiCreatedResponse({ standardSchema: householdResponseSchema })
  create(
    @CurrentUser() actor: AuthUser,
    @Body({ schema: createHouseholdSchema }) body: CreateHousehold,
  ) {
    return this.households.create(actor, body);
  }

  @Patch(':id')
  @Can(ResidencePolicy, 'manage')
  @ApiOperation({
    summary: 'Sửa hộ khẩu; chủ hộ phải là thành viên đang cư trú của hộ',
  })
  @ApiOkResponse({ standardSchema: householdResponseSchema })
  update(
    @CurrentUser() actor: AuthUser,
    @Param('id', { schema: uuidParamSchema }) id: string,
    @Body({ schema: updateHouseholdSchema }) body: UpdateHousehold,
  ) {
    return this.households.update(actor, id, body);
  }

  @Delete(':id')
  @Can(ResidencePolicy, 'manage')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xoá hộ khẩu (409 nếu còn nhân khẩu)' })
  @ApiNoContentResponse()
  async remove(
    @CurrentUser() actor: AuthUser,
    @Param('id', { schema: uuidParamSchema }) id: string,
  ) {
    await this.households.remove(actor, id);
  }
}
