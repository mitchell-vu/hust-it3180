import { Injectable } from '@nestjs/common';
import type { Prisma, ResidenceKind } from '../../generated/prisma/client.js';
import type { Tx } from '../../common/database/transaction.js';
import {
  type Paginated,
  paginate,
  toSkipTake,
} from '../../common/pagination/pagination.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type {
  ListResidenceHistoryQuery,
  ResidenceChangeResponse,
} from './residence-history.schemas.js';

export interface ResidenceChangeInput<T> {
  kind: ResidenceKind;
  recordId: string;
  /** Response của API trước thay đổi; bỏ trống khi thêm mới. */
  before?: T;
  /** Response của API sau thay đổi; bỏ trống khi xoá. */
  after?: T;
  actorId: string;
}

const toJson = (value: unknown) =>
  value === undefined ? undefined : (value as Prisma.InputJsonValue);

/** Nhật ký thay đổi hồ sơ dân cư (căn hộ, hộ khẩu, nhân khẩu, tạm trú / tạm vắng). */
@Injectable()
export class ResidenceHistoryService {
  constructor(private readonly prisma: PrismaService) {}

  /** Ghi trong cùng transaction với thao tác, để không có thay đổi nào thiếu lịch sử. */
  async record<T>(
    tx: Tx,
    { kind, recordId, before, after, actorId }: ResidenceChangeInput<T>,
  ): Promise<void> {
    await tx.residenceChange.create({
      data: {
        kind,
        recordId,
        before: toJson(before),
        after: toJson(after),
        actorId,
      },
    });
  }

  /**
   * Lịch sử của một hồ sơ, mới nhất trước. Với hộ khẩu, gồm cả thay đổi của các nhân khẩu
   * từng thuộc hộ (thêm, chuyển đến, chuyển đi, đổi trạng thái…).
   */
  async listForRecord(
    query: ListResidenceHistoryQuery,
  ): Promise<Paginated<ResidenceChangeResponse>> {
    const { kind, recordId, page, pageSize } = query;
    const where: Prisma.ResidenceChangeWhereInput = {
      OR: [
        { kind, recordId },
        ...(kind === 'households'
          ? [
              {
                kind: 'residents' as const,
                before: { path: ['householdId'], equals: recordId },
              },
              {
                kind: 'residents' as const,
                after: { path: ['householdId'], equals: recordId },
              },
            ]
          : []),
      ],
    };
    const [rows, total] = await this.prisma.$transaction([
      this.prisma.residenceChange.findMany({
        where,
        include: { actor: { select: { id: true, name: true } } },
        orderBy: [{ at: 'desc' }, { id: 'desc' }],
        ...toSkipTake({ page, pageSize }),
      }),
      this.prisma.residenceChange.count({ where }),
    ]);
    const items = rows.map((row) => ({
      id: row.id,
      kind: row.kind,
      recordId: row.recordId,
      action:
        row.before === null
          ? ('created' as const)
          : row.after === null
            ? ('deleted' as const)
            : ('updated' as const),
      before: row.before as Record<string, unknown> | null,
      after: row.after as Record<string, unknown> | null,
      actor: row.actor,
      at: row.at.toISOString(),
    }));
    return paginate(items, total, { page, pageSize });
  }
}
