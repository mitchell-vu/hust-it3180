import { HttpStatus, Injectable } from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import {
  type Prisma,
  UserRole,
  UserStatus,
} from '../../generated/prisma/client.js';
import { AppException } from '../../common/errors/app.exception.js';
import { ErrorCode } from '../../common/errors/error-codes.js';
import {
  isRecordNotFound,
  isUniqueViolation,
} from '../../common/errors/prisma-errors.js';
import {
  type Paginated,
  paginate,
} from '../../common/pagination/pagination.js';
import { toUserResponse, type UserResponse } from './users.mapper.js';
import { UsersRepository } from './users.repository.js';
import type {
  CreateUser,
  ListUsersQuery,
  UpdateUser,
} from './users.schemas.js';
import type { AuthUser } from './users.types.js';

const userNotFound = () =>
  new AppException(
    ErrorCode.USER_NOT_FOUND,
    'Tài khoản không còn tồn tại.',
    HttpStatus.NOT_FOUND,
  );
const lastAdmin = () =>
  new AppException(
    ErrorCode.LAST_ADMIN,
    'Hệ thống phải còn ít nhất một quản trị viên đang hoạt động.',
    HttpStatus.CONFLICT,
  );
const cannotModifySelf = (action: string) =>
  new AppException(
    ErrorCode.CANNOT_MODIFY_SELF,
    `Bạn không thể ${action} chính tài khoản của mình.`,
    HttpStatus.CONFLICT,
  );

const emailTaken = () =>
  new AppException(
    ErrorCode.EMAIL_ALREADY_EXISTS,
    'Email này đã được dùng cho một tài khoản khác.',
    HttpStatus.CONFLICT,
    { email: 'Email này đã được dùng cho một tài khoản khác.' },
  );

/** Admin quản trị tài khoản thành viên BQT. */
@Injectable()
export class UsersService {
  constructor(
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async list(query: ListUsersQuery): Promise<Paginated<UserResponse>> {
    const { search, role, status, sortBy, sortOrder, ...pagination } = query;
    const { items, total } = await this.users.list(
      { search, role, status },
      { sortBy, sortOrder },
      pagination,
    );
    return paginate(items.map(toUserResponse), total, pagination);
  }

  async findOne(id: string): Promise<UserResponse> {
    const user = await this.users.findById(id);
    if (!user) throw userNotFound();
    return toUserResponse(user);
  }

  async create(input: CreateUser): Promise<UserResponse> {
    const passwordHash = await this.passwordHasher.hash(input.password);
    try {
      const user = await this.users.create({
        name: input.name,
        email: input.email,
        phone: input.phone ?? null,
        role: input.role,
        passwordHash,
      });
      return toUserResponse(user);
    } catch (error) {
      if (isUniqueViolation(error)) throw emailTaken();
      throw error;
    }
  }

  /** Admin sửa họ tên, email, SĐT và vai trò của một tài khoản. */
  async update(
    actor: AuthUser,
    id: string,
    input: UpdateUser,
  ): Promise<UserResponse> {
    try {
      return await this.users.withActiveAdminsLocked(
        async (tx, activeAdminIds) => {
          const target = await this.requireUser(tx, id);
          if (target.role !== input.role) {
            if (actor.id === id) throw cannotModifySelf('đổi vai trò cho');
            this.assertKeepsAnAdmin(target, activeAdminIds);
          }
          return toUserResponse(
            await this.users.update(
              id,
              {
                name: input.name,
                email: input.email,
                phone: input.phone ?? null,
                role: input.role,
              },
              tx,
            ),
          );
        },
      );
    } catch (error) {
      if (isUniqueViolation(error)) throw emailTaken();
      throw error;
    }
  }

  /** Đặt mật khẩu tạm mới cho thành viên quên mật khẩu; mọi phiên cũ của họ bị đăng xuất. */
  async resetPassword(
    actor: AuthUser,
    id: string,
    password: string,
  ): Promise<void> {
    if (actor.id === id) throw cannotModifySelf('đặt lại mật khẩu cho');
    const target = await this.users.findById(id);
    if (!target) throw userNotFound();
    await this.users.updatePasswordHash(
      id,
      await this.passwordHasher.hash(password),
    );
    await this.tokens.revokeAll(id);
  }

  /** Vai trò được đọc lại từ DB ở mỗi request nên quyền mới có hiệu lực ngay, không cần thu hồi token. */
  async updateRole(id: string, role: UserRole): Promise<UserResponse> {
    return this.users.withActiveAdminsLocked(async (tx, activeAdminIds) => {
      const target = await this.requireUser(tx, id);
      if (target.role === role) return toUserResponse(target);
      this.assertKeepsAnAdmin(target, activeAdminIds);
      return toUserResponse(await this.users.update(id, { role }, tx));
    });
  }

  async updateStatus(
    actor: AuthUser,
    id: string,
    status: UserStatus,
  ): Promise<UserResponse> {
    if (actor.id === id && status === UserStatus.locked)
      throw cannotModifySelf('khoá');
    const updated = await this.users.withActiveAdminsLocked(
      async (tx, activeAdminIds) => {
        const target = await this.requireUser(tx, id);
        if (target.status === status) return target;
        if (status === UserStatus.locked)
          this.assertKeepsAnAdmin(target, activeAdminIds);
        return this.users.update(id, { status }, tx);
      },
    );
    // Tài khoản bị khoá: access token hết hiệu lực ngay (provider load lại user), refresh token bị thu hồi.
    if (status === UserStatus.locked) await this.tokens.revokeAll(id);
    return toUserResponse(updated);
  }

  async remove(actor: AuthUser, id: string): Promise<void> {
    if (actor.id === id) throw cannotModifySelf('xoá');
    await this.users.withActiveAdminsLocked(async (tx, activeAdminIds) => {
      const target = await this.requireUser(tx, id);
      this.assertKeepsAnAdmin(target, activeAdminIds);
      try {
        await this.users.delete(id, tx);
      } catch (error) {
        if (isRecordNotFound(error)) throw userNotFound();
        throw error;
      }
    });
    // refresh_tokens xoá theo (ON DELETE CASCADE).
  }

  private async requireUser(
    tx: Prisma.TransactionClient,
    id: string,
  ): Promise<AuthUser> {
    const user = await this.users.findById(id, tx);
    if (!user) throw userNotFound();
    return user;
  }

  /** Hạ quyền / khoá / xoá `target` không được làm hệ thống mất admin đang hoạt động cuối cùng. */
  private assertKeepsAnAdmin(target: AuthUser, activeAdminIds: string[]) {
    const isActiveAdmin =
      target.role === UserRole.admin && target.status === UserStatus.active;
    if (
      isActiveAdmin &&
      activeAdminIds.filter((adminId) => adminId !== target.id).length === 0
    ) {
      throw lastAdmin();
    }
  }
}
