import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
} from '@nestjs/common';
import {
  CurrentSession,
  CurrentUser,
  type JwtClaims,
} from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { tokenPairSchema } from '../auth/auth.schemas.js';
import { userResponseSchema } from '../users/users.mapper.js';
import type { AuthUser } from '../users/users.types.js';
import {
  type ChangePassword,
  changePasswordSchema,
  type UpdateProfile,
  updateProfileSchema,
} from './account.schemas.js';
import { AccountService } from './account.service.js';

/** Mọi người đã đăng nhập đều dùng được, và chỉ tác động lên chính tài khoản của mình. */
@ApiTags('Account (me)')
@ApiBearerAuth()
@Can.Anyone()
@Controller('me')
export class AccountController {
  constructor(private readonly account: AccountService) {}

  @Get()
  @ApiOperation({ summary: 'Hồ sơ của tôi' })
  @ApiOkResponse({ standardSchema: userResponseSchema })
  getProfile(@CurrentUser() user: AuthUser) {
    return this.account.getProfile(user);
  }

  @Patch()
  @ApiOperation({ summary: 'Sửa họ tên, số điện thoại' })
  @ApiOkResponse({ standardSchema: userResponseSchema })
  updateProfile(
    @CurrentUser() user: AuthUser,
    @Body({ schema: updateProfileSchema }) body: UpdateProfile,
  ) {
    return this.account.updateProfile(user, body);
  }

  @Post('change-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Đổi mật khẩu: đăng xuất mọi thiết bị khác, trả cặp token mới cho thiết bị này',
  })
  @ApiOkResponse({ standardSchema: tokenPairSchema })
  changePassword(
    @CurrentUser() user: AuthUser,
    @CurrentSession() claims: JwtClaims,
    @Body({ schema: changePasswordSchema }) body: ChangePassword,
  ) {
    return this.account.changePassword(user, claims, body);
  }
}
