import { Module } from '@nestjs/common';
import { MailModule } from '../mail/mail.module.js';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthProvider } from './jwt-auth.provider.js';
import { PasswordResetRepository } from './password-reset.repository.js';
import { PasswordResetService } from './password-reset.service.js';
import { PrismaRefreshTokenStore } from './prisma-refresh-token.store.js';

/**
 * Đăng nhập, token, quên mật khẩu. `AuthenticationModule.forRootAsync()` (global guard, TokenService,
 * PasswordHasher) đăng ký ở AppModule; module này cung cấp provider xác thực bearer và store refresh token.
 */
@Module({
  imports: [UsersModule, MailModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    PasswordResetService,
    PasswordResetRepository,
    JwtAuthProvider,
    PrismaRefreshTokenStore,
  ],
})
export class AuthModule {}
