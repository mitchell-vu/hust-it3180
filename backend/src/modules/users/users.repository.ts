import { Injectable } from '@nestjs/common';
import {
  type Prisma,
  UserRole,
  UserStatus,
} from '../../generated/prisma/client.js';
import { findIdsByUnaccentSearch } from '../../common/database/unaccent-search.js';
import {
  type PaginationQuery,
  toSkipTake,
} from '../../common/pagination/pagination.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { AuthUser } from './users.types.js';

/** Các cột được phép đi ra khỏi repository: password hash không bao giờ nằm trong đây. */
const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  status: true,
  createdAt: true,
} as const satisfies Prisma.UserSelect;

export interface UserListFilter {
  search?: string;
  role?: UserRole;
  status?: UserStatus;
}

export interface CreateUserData {
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  passwordHash: string;
}

export type UpdateUserData = Partial<
  Pick<AuthUser, 'name' | 'phone' | 'role' | 'status'>
>;

type Tx = Prisma.TransactionClient;

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string, db: Tx = this.prisma): Promise<AuthUser | null> {
    return db.user.findUnique({ where: { id }, select: USER_SELECT });
  }

  /** Cho đăng nhập: user + hash. Hash chỉ dùng để verify, không trả ra ngoài service. */
  async findCredentialsByEmail(
    email: string,
  ): Promise<{ user: AuthUser; passwordHash: string } | null> {
    const row = await this.prisma.user.findUnique({
      where: { email },
      select: { ...USER_SELECT, passwordHash: true },
    });
    if (!row) return null;
    const { passwordHash, ...user } = row;
    return { user, passwordHash };
  }

  findByEmail(email: string): Promise<AuthUser | null> {
    return this.prisma.user.findUnique({
      where: { email },
      select: USER_SELECT,
    });
  }

  async findPasswordHash(id: string): Promise<string | null> {
    const row = await this.prisma.user.findUnique({
      where: { id },
      select: { passwordHash: true },
    });
    return row?.passwordHash ?? null;
  }

  async updatePasswordHash(
    id: string,
    passwordHash: string,
    db: Tx = this.prisma,
  ): Promise<void> {
    await db.user.update({ where: { id }, data: { passwordHash } });
  }

  async list(
    filter: UserListFilter,
    pagination: PaginationQuery,
  ): Promise<{ items: AuthUser[]; total: number }> {
    const where: Prisma.UserWhereInput = {
      role: filter.role,
      status: filter.status,
      // Tìm theo tên, email, SĐT, không dấu.
      ...(filter.search && {
        id: {
          in: await findIdsByUnaccentSearch(
            this.prisma,
            'users',
            filter.search,
          ),
        },
      }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: USER_SELECT,
        orderBy: { createdAt: 'desc' },
        ...toSkipTake(pagination),
      }),
      this.prisma.user.count({ where }),
    ]);
    return { items, total };
  }

  /** @throws Prisma P2002 khi trùng email. */
  create(data: CreateUserData): Promise<AuthUser> {
    return this.prisma.user.create({ data, select: USER_SELECT });
  }

  update(
    id: string,
    data: UpdateUserData,
    db: Tx = this.prisma,
  ): Promise<AuthUser> {
    return db.user.update({ where: { id }, data, select: USER_SELECT });
  }

  async delete(id: string, db: Tx = this.prisma): Promise<void> {
    await db.user.delete({ where: { id } });
  }

  /**
   * Chạy `fn` trong transaction sau khi khoá (FOR UPDATE) các dòng admin đang hoạt động,
   * nên hai request cùng hạ quyền/khoá/xoá hai admin cuối không thể cùng lọt qua kiểm tra "còn admin".
   */
  withActiveAdminsLocked<T>(
    fn: (tx: Tx, activeAdminIds: string[]) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM users WHERE role = 'admin' AND status = 'active' FOR UPDATE`;
      return fn(
        tx,
        rows.map((row) => row.id),
      );
    });
  }
}
