import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Throttle } from '@nestjs/throttler';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthUser } from '../users/users.types.js';
import {
  authUserResponseSchema,
  type ForgotPassword,
  forgotPasswordSchema,
  type Login,
  loginResponseSchema,
  loginSchema,
  type RefreshTokenBody,
  refreshTokenSchema,
  type ResetPassword,
  resetPasswordSchema,
  tokenPairSchema,
  type VerifyOtp,
  verifyOtpResponseSchema,
  verifyOtpSchema,
} from './auth.schemas.js';
import { AuthService } from './auth.service.js';
import { PasswordResetService } from './password-reset.service.js';

const ONE_MINUTE = 60_000;

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly passwordReset: PasswordResetService,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: ONE_MINUTE } })
  @ApiOperation({
    summary:
      'Đăng nhập bằng email + mật khẩu → access token (15 phút) + refresh token',
  })
  @ApiOkResponse({ standardSchema: loginResponseSchema })
  login(@Body({ schema: loginSchema }) body: Login) {
    return this.auth.login(body);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: ONE_MINUTE } })
  @ApiOperation({
    summary:
      'Đổi refresh token lấy cặp token mới (refresh token chỉ dùng được một lần)',
  })
  @ApiOkResponse({ standardSchema: tokenPairSchema })
  refresh(@Body({ schema: refreshTokenSchema }) body: RefreshTokenBody) {
    return this.auth.refresh(body.refreshToken);
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary:
      'Đăng xuất: thu hồi refresh token (và cả chuỗi token sinh ra từ nó)',
  })
  @ApiNoContentResponse()
  async logout(@Body({ schema: refreshTokenSchema }) body: RefreshTokenBody) {
    await this.auth.logout(body.refreshToken);
  }

  @Get('me')
  @Can.Anyone()
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Người đang đăng nhập + danh sách quyền (dựng menu, chặn route ở FE)',
  })
  @ApiOkResponse({ standardSchema: authUserResponseSchema })
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user);
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 3, ttl: ONE_MINUTE } })
  @ApiOperation({
    summary:
      'Bước 1 quên mật khẩu: gửi OTP 6 số về email (v1.0: OTP in ra log server). Luôn trả 204, kể cả email không tồn tại',
  })
  @ApiNoContentResponse()
  async forgotPassword(
    @Body({ schema: forgotPasswordSchema }) body: ForgotPassword,
  ) {
    await this.passwordReset.requestOtp(body.email);
  }

  @Public()
  @Post('forgot-password/verify')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: ONE_MINUTE } })
  @ApiOperation({
    summary: 'Bước 2: OTP đúng → reset token dùng một lần (15 phút)',
  })
  @ApiOkResponse({ standardSchema: verifyOtpResponseSchema })
  verifyOtp(@Body({ schema: verifyOtpSchema }) body: VerifyOtp) {
    return this.passwordReset.verifyOtp(body.email, body.otp);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Throttle({ default: { limit: 10, ttl: ONE_MINUTE } })
  @ApiOperation({
    summary: 'Bước 3: đặt mật khẩu mới, thu hồi mọi phiên đang đăng nhập',
  })
  @ApiNoContentResponse()
  async resetPassword(
    @Body({ schema: resetPasswordSchema }) body: ResetPassword,
  ) {
    await this.passwordReset.resetPassword(body.resetToken, body.password);
  }
}
