import { HttpStatus, Injectable } from '@nestjs/common';
import {
  type JwtClaims,
  PasswordHasher,
  TokenService,
} from '@nestjs/authentication';
import { AppException } from '../../common/errors/app.exception.js';
import { ErrorCode } from '../../common/errors/error-codes.js';
import { toTokenPairResponse } from '../auth/auth.mapper.js';
import type { TokenPairResponse } from '../auth/auth.schemas.js';
import { REMEMBER_CLAIM } from '../auth/prisma-refresh-token.store.js';
import { toUserResponse, type UserResponse } from '../users/users.mapper.js';
import { UsersRepository } from '../users/users.repository.js';
import type { AuthUser } from '../users/users.types.js';
import type { ChangePassword, UpdateProfile } from './account.schemas.js';

/** Tài khoản của chính người đang đăng nhập. */
@Injectable()
export class AccountService {
  constructor(
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  getProfile(user: AuthUser): UserResponse {
    return toUserResponse(user);
  }

  async updateProfile(
    user: AuthUser,
    input: UpdateProfile,
  ): Promise<UserResponse> {
    const updated = await this.users.update(user.id, {
      name: input.name,
      phone: input.phone ?? null,
    });
    return toUserResponse(updated);
  }

  /**
   * Đổi mật khẩu rồi thu hồi mọi refresh token của user (đăng xuất các thiết bị khác),
   * và cấp cặp token mới cho thiết bị đang dùng, giữ nguyên lựa chọn "Ghi nhớ".
   */
  async changePassword(
    user: AuthUser,
    claims: JwtClaims,
    input: ChangePassword,
  ): Promise<TokenPairResponse> {
    const currentHash = await this.users.findPasswordHash(user.id);
    if (
      !(await this.passwordHasher.verify(input.currentPassword, currentHash))
    ) {
      throw new AppException(
        ErrorCode.WRONG_CURRENT_PASSWORD,
        'Mật khẩu hiện tại không đúng.',
        HttpStatus.BAD_REQUEST,
        {
          currentPassword: 'Mật khẩu hiện tại không đúng.',
        },
      );
    }

    await this.users.updatePasswordHash(
      user.id,
      await this.passwordHasher.hash(input.newPassword),
    );
    await this.tokens.revokeAll(user.id);

    const remember = claims[REMEMBER_CLAIM] !== false;
    const tokens = await this.tokens.issue(user.id, {
      method: 'password',
      claims: { [REMEMBER_CLAIM]: remember },
    });
    return toTokenPairResponse(tokens);
  }
}
