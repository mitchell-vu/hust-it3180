import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  type JwtClaims,
  JwtBearerProvider,
} from '@nestjs/authentication';
import { UserStatus } from '../../generated/prisma/enums.js';
import { UsersRepository } from '../users/users.repository.js';
import type { AuthUser } from '../users/users.types.js';

/**
 * Xác thực `Authorization: Bearer <accessToken>`. Chữ ký và hạn được kiểm tra theo `accessToken`
 * của AuthenticationModule; sau đó load lại user từ DB ở **mỗi request**, nên tài khoản bị xoá,
 * bị khoá hay đổi vai trò có hiệu lực ngay, không chờ token hết hạn.
 */
@Injectable()
export class JwtAuthProvider extends JwtBearerProvider<AuthUser> {
  constructor(
    private readonly users: UsersRepository,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  protected async validate({ sub }: JwtClaims): Promise<AuthUser | null> {
    if (!sub) return null;
    const user = await this.users.findById(sub);
    return user?.status === UserStatus.active ? user : null;
  }
}
