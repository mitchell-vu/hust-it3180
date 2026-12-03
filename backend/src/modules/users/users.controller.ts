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
import { paginatedSchema } from '../../common/pagination/pagination.js';
import { uuidParamSchema } from '../../common/validation/validation.js';
import { userResponseSchema } from './users.mapper.js';
import { UserPolicy } from './users.policy.js';
import {
  type CreateUser,
  createUserSchema,
  type ListUsersQuery,
  listUsersQuerySchema,
  type ResetUserPassword,
  resetUserPasswordSchema,
  type UpdateUser,
  updateUserSchema,
  type UpdateUserRole,
  updateUserRoleSchema,
  type UpdateUserStatus,
  updateUserStatusSchema,
} from './users.schemas.js';
import { UsersService } from './users.service.js';
import type { AuthUser } from './users.types.js';

@ApiTags('Users (admin)')
@ApiBearerAuth()
@Can(UserPolicy, 'manage')
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @ApiOperation({
    summary:
      'Danh sách tài khoản (lọc theo tên/email/SĐT, vai trò, trạng thái)',
  })
  @ApiOkResponse({ standardSchema: paginatedSchema(userResponseSchema) })
  list(@Query({ schema: listUsersQuerySchema }) query: ListUsersQuery) {
    return this.users.list(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Chi tiết một tài khoản' })
  @ApiOkResponse({ standardSchema: userResponseSchema })
  findOne(@Param('id', { schema: uuidParamSchema }) id: string) {
    return this.users.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Tạo tài khoản cho thành viên BQT (mật khẩu tạm)' })
  @ApiCreatedResponse({ standardSchema: userResponseSchema })
  create(@Body({ schema: createUserSchema }) body: CreateUser) {
    return this.users.create(body);
  }

  @Patch(':id')
  @ApiOperation({
    summary:
      'Sửa thông tin tài khoản (họ tên, email, SĐT, vai trò). Không tự đổi vai trò của mình, không bỏ admin đang hoạt động cuối cùng',
  })
  @ApiOkResponse({ standardSchema: userResponseSchema })
  update(
    @CurrentUser() actor: AuthUser,
    @Param('id', { schema: uuidParamSchema }) id: string,
    @Body({ schema: updateUserSchema }) body: UpdateUser,
  ) {
    return this.users.update(actor, id, body);
  }

  @Post(':id/reset-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary:
      'Đặt lại mật khẩu tạm cho thành viên khác; thu hồi toàn bộ phiên đăng nhập của tài khoản đó',
  })
  @ApiNoContentResponse()
  async resetPassword(
    @CurrentUser() actor: AuthUser,
    @Param('id', { schema: uuidParamSchema }) id: string,
    @Body({ schema: resetUserPasswordSchema }) body: ResetUserPassword,
  ) {
    await this.users.resetPassword(actor, id, body.password);
  }

  @Patch(':id/role')
  @ApiOperation({
    summary: 'Đổi vai trò (không được bỏ admin đang hoạt động cuối cùng)',
  })
  @ApiOkResponse({ standardSchema: userResponseSchema })
  updateRole(
    @Param('id', { schema: uuidParamSchema }) id: string,
    @Body({ schema: updateUserRoleSchema }) body: UpdateUserRole,
  ) {
    return this.users.updateRole(id, body.role);
  }

  @Patch(':id/status')
  @ApiOperation({
    summary:
      'Khoá / mở khoá tài khoản. Khoá thì thu hồi toàn bộ phiên của tài khoản đó',
  })
  @ApiOkResponse({ standardSchema: userResponseSchema })
  updateStatus(
    @CurrentUser() actor: AuthUser,
    @Param('id', { schema: uuidParamSchema }) id: string,
    @Body({ schema: updateUserStatusSchema }) body: UpdateUserStatus,
  ) {
    return this.users.updateStatus(actor, id, body.status);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xoá tài khoản' })
  @ApiNoContentResponse()
  async remove(
    @CurrentUser() actor: AuthUser,
    @Param('id', { schema: uuidParamSchema }) id: string,
  ) {
    await this.users.remove(actor, id);
  }
}
