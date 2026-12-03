import { Injectable } from '@nestjs/common';
import { toSkipTake } from '../../common/pagination/pagination.js';
import type { Prisma, ResidenceKind } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { ListResidenceChanges } from './residence-changes.schemas.js';

interface ChangeData {
  kind: ResidenceKind;
  recordId: string;
  actorId: string;
  before?: Prisma.InputJsonObject;
  after?: Prisma.InputJsonObject;
}

export function recordResidenceChange(
  tx: Prisma.TransactionClient,
  data: ChangeData,
) {
  return tx.residenceChange.create({ data });
}

@Injectable()
export class ResidenceChangesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListResidenceChanges) {
    const own = { kind: query.kind, recordId: query.recordId };
    // Lịch sử của một hộ khẩu gồm cả thay đổi của các nhân khẩu từng thuộc hộ (thêm, chuyển đến / đi…).
    // Chỉ dùng OR khi cần: Prisma coi `OR: [{}]` là không khớp dòng nào.
    const where: Prisma.ResidenceChangeWhereInput =
      query.kind === 'households' && query.recordId
        ? {
            OR: [
              own,
              {
                kind: 'residents',
                before: { path: ['householdId'], equals: query.recordId },
              },
              {
                kind: 'residents',
                after: { path: ['householdId'], equals: query.recordId },
              },
            ],
          }
        : own;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.residenceChange.findMany({
        where,
        orderBy: [{ at: 'desc' }, { id: 'desc' }],
        ...toSkipTake(query),
      }),
      this.prisma.residenceChange.count({ where }),
    ]);
    // Không có quan hệ tới users (tài khoản có thể bị xoá sau đó): tra tên người thực hiện theo lô.
    const actors = await this.prisma.user.findMany({
      where: { id: { in: [...new Set(items.map((item) => item.actorId))] } },
      select: { id: true, name: true },
    });
    const names = new Map(actors.map((actor) => [actor.id, actor.name]));
    return {
      items: items.map((item) => ({
        ...item,
        actorName: names.get(item.actorId) ?? null,
      })),
      total,
    };
  }
}
