import { Injectable } from '@nestjs/common';
import {
  AuthenticationStorage,
  type RefreshTokenRecord,
  type RefreshTokenStore,
} from '@nestjs/authentication';
import type { Prisma, RefreshToken } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

/** Claim gắn vào family lúc đăng nhập: false = không tick "Ghi nhớ 30 ngày". */
export const REMEMBER_CLAIM = 'remember';
/** Family không "ghi nhớ" sống tối đa 1 ngày (thay vì REFRESH_TOKEN_TTL). */
export const SHORT_SESSION_MS = 24 * 60 * 60 * 1000;

const toRecord = (row: RefreshToken): RefreshTokenRecord => ({
  id: row.id,
  familyId: row.familyId,
  userId: row.userId,
  createdAt: row.createdAt,
  expiresAt: row.expiresAt,
  familyExpiresAt: row.familyExpiresAt,
  // Hợp đồng của store: trường tuỳ chọn trả về undefined, không phải null.
  ...(row.usedAt && { usedAt: row.usedAt }),
  ...(row.claims !== null && { claims: row.claims as Record<string, unknown> }),
});

const earliest = (a: Date, b: Date) => (a < b ? a : b);

/**
 * Lưu refresh token của TokenService vào Postgres (bộ nhớ trong bị cấm ở production và mất khi restart).
 * Các quy tắc lấy từ `RefreshTokenStore`: đánh dấu đã dùng bằng một câu UPDATE có điều kiện,
 * và thu hồi family phải phủ cả token của family được lưu sau thời điểm thu hồi.
 */
@Injectable()
export class PrismaRefreshTokenStore implements RefreshTokenStore {
  constructor(
    private readonly prisma: PrismaService,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ refreshTokens: this });
  }

  async getRefreshToken(id: string): Promise<RefreshTokenRecord | undefined> {
    const row = await this.prisma.refreshToken.findUnique({ where: { id } });
    return row ? toRecord(row) : undefined;
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    let { expiresAt, familyExpiresAt } = record;
    // "Ghi nhớ 30 ngày" không được tick: cả family hết hạn sau 1 ngày, dù xoay vòng bao nhiêu lần.
    if (record.claims?.[REMEMBER_CLAIM] === false) {
      familyExpiresAt = earliest(
        familyExpiresAt,
        new Date(record.createdAt.getTime() + SHORT_SESSION_MS),
      );
      expiresAt = earliest(expiresAt, familyExpiresAt);
    }

    await this.prisma.$transaction([
      // Dọn token và family đã thu hồi mà family đã hết hạn tuyệt đối: store không phình mãi.
      this.prisma.refreshToken.deleteMany({
        where: { familyExpiresAt: { lt: record.createdAt } },
      }),
      this.prisma.revokedRefreshTokenFamily.deleteMany({
        where: { expiresAt: { lt: record.createdAt } },
      }),
      this.prisma.refreshToken.create({
        data: {
          id: record.id,
          familyId: record.familyId,
          userId: record.userId,
          createdAt: record.createdAt,
          expiresAt,
          familyExpiresAt,
          usedAt: record.usedAt ?? null,
          claims: (record.claims ?? undefined) as
            Prisma.InputJsonValue | undefined,
        },
      }),
    ]);
  }

  async markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    // Một câu UPDATE có điều kiện (compare-and-set): trong các lượt gọi đồng thời chỉ một lượt được true.
    const { count } = await this.prisma.refreshToken.updateMany({
      where: { id, usedAt: null },
      data: { usedAt: at },
    });
    return count === 1;
  }

  async revokeRefreshTokenFamily(familyId: string): Promise<void> {
    const latest = await this.prisma.refreshToken.findFirst({
      where: { familyId },
      orderBy: { familyExpiresAt: 'desc' },
      select: { familyExpiresAt: true },
    });
    // Không biết hạn của family (chưa có token nào): giữ bản ghi thu hồi 90 ngày, bằng absoluteTtl mặc định.
    const expiresAt =
      latest?.familyExpiresAt ?? new Date(Date.now() + 90 * SHORT_SESSION_MS);
    await this.prisma.revokedRefreshTokenFamily.upsert({
      where: { familyId },
      create: { familyId, expiresAt },
      update: {},
    });
  }

  async isRefreshTokenFamilyRevoked(familyId: string): Promise<boolean> {
    const row = await this.prisma.revokedRefreshTokenFamily.findUnique({
      where: { familyId },
      select: { familyId: true },
    });
    return row !== null;
  }

  async revokeUserRefreshTokens(userId: string): Promise<void> {
    const families = await this.prisma.refreshToken.groupBy({
      by: ['familyId'],
      where: { userId },
      _max: { familyExpiresAt: true },
    });
    if (families.length === 0) return;
    await this.prisma.revokedRefreshTokenFamily.createMany({
      data: families.map(({ familyId, _max }) => ({
        familyId,
        expiresAt: _max.familyExpiresAt ?? new Date(),
      })),
      skipDuplicates: true,
    });
  }
}
