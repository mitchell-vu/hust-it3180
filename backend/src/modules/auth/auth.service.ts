import { HttpStatus, Injectable } from '@nestjs/common';
import {
  PasswordHasher,
  RefreshTokenError,
  TokenService,
} from '@nestjs/authentication';
import { UserStatus } from '../../generated/prisma/enums.js';
import { AppException } from '../../common/errors/app.exception.js';
import { ErrorCode } from '../../common/errors/error-codes.js';
import { UsersRepository } from '../users/users.repository.js';
import type { AuthUser } from '../users/users.types.js';
import { toAuthUserResponse, toTokenPairResponse } from './auth.mapper.js';
import type {
  AuthUserResponse,
  Login,
  LoginResponse,
  TokenPairResponse,
} from './auth.schemas.js';
import { REMEMBER_CLAIM } from './prisma-refresh-token.store.js';

const invalidRefreshToken = () =>
  new AppException(
    ErrorCode.INVALID_REFRESH_TOKEN,
    'Phiên đăng nhập không còn hợp lệ. Vui lòng đăng nhập lại.',
    HttpStatus.UNAUTHORIZED,
  );

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async login({ email, password, remember }: Login): Promise<LoginResponse> {
    const found = await this.users.findCredentialsByEmail(email);
    // Luôn verify (với hash giả khi không có user): sai email và sai mật khẩu mất cùng thời gian, trả cùng lỗi.
    const valid = await this.passwordHasher.verify(
      password,
      found?.passwordHash,
    );
    if (!valid || !found) {
      throw new AppException(
        ErrorCode.INVALID_CREDENTIALS,
        'Email hoặc mật khẩu không đúng.',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const { user, passwordHash } = found;
    // Chỉ báo "bị khoá" sau khi mật khẩu đúng, để không lộ trạng thái tài khoản cho người đoán mò.
    if (user.status === UserStatus.locked) {
      throw new AppException(
        ErrorCode.ACCOUNT_LOCKED,
        'Tài khoản đã bị khoá. Vui lòng liên hệ quản trị viên.',
        HttpStatus.FORBIDDEN,
      );
    }
    if (this.passwordHasher.needsRehash(passwordHash)) {
      await this.users.updatePasswordHash(
        user.id,
        await this.passwordHasher.hash(password),
      );
    }

    const tokens = await this.tokens.issue(user.id, {
      method: 'password',
      claims: { [REMEMBER_CLAIM]: remember },
    });
    return { ...toTokenPairResponse(tokens), user: toAuthUserResponse(user) };
  }

  /** Đổi refresh token (dùng một lần) lấy cặp token mới. Token bị dùng lại → thu hồi cả family. */
  async refresh(refreshToken: string): Promise<TokenPairResponse> {
    try {
      const tokens = await this.tokens.refresh(refreshToken, {
        // Chạy trước khi token bị tiêu: tài khoản đã bị xoá/khoá thì không được gia hạn phiên.
        claims: async (claims, userId) => {
          const user = await this.users.findById(userId);
          if (user?.status !== UserStatus.active) throw invalidRefreshToken();
          return claims;
        },
      });
      return toTokenPairResponse(tokens);
    } catch (error) {
      if (error instanceof RefreshTokenError) throw invalidRefreshToken();
      throw error;
    }
  }

  /** Đăng xuất thiết bị đang giữ refresh token. Token lạ cũng trả cùng kết quả (RFC 7009). */
  async logout(refreshToken: string): Promise<void> {
    await this.tokens.revoke(refreshToken);
  }

  me(user: AuthUser): AuthUserResponse {
    return toAuthUserResponse(user);
  }
}
