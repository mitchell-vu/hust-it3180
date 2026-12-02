import { Injectable } from '@nestjs/common';
import type { Prisma, StayType } from '../../generated/prisma/client.js';
import { type Tx } from '../../common/database/transaction.js';
import { findIdsByUnaccentSearch } from '../../common/database/unaccent-search.js';
import {
  type PaginationQuery,
  toSkipTake,
} from '../../common/pagination/pagination.js';
import { PrismaService } from '../../prisma/prisma.service.js';

export const STAY_INCLUDE = {
  resident: { select: { name: true } },
} as const satisfies Prisma.StayInclude;

export type StayRow = Prisma.StayGetPayload<{ include: typeof STAY_INCLUDE }>;

export interface StayData {
  type: StayType;
  residentId: string | null;
  guestName: string | null;
  guestIdentity: string | null;
  startDate: Date;
  endDate: Date;
  address: string;
  reason: string | null;
}

@Injectable()
export class StaysRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(fn);
  }

  async list(
    filter: {
      search?: string;
      type?: StayType;
      residentId?: string;
      activeOn?: Date;
    },
    pagination: PaginationQuery,
  ): Promise<{ items: StayRow[]; total: number }> {
    const where: Prisma.StayWhereInput = {
      // Khớp thông tin khách / địa chỉ của đăng ký, hoặc tên / CCCD / SĐT của nhân khẩu.
      ...(filter.search && {
        OR: [
          {
            id: {
              in: await findIdsByUnaccentSearch(
                this.prisma,
                'stays',
                filter.search,
              ),
            },
          },
          {
            residentId: {
              in: await findIdsByUnaccentSearch(
                this.prisma,
                'residents',
                filter.search,
              ),
            },
          },
        ],
      }),
      type: filter.type,
      residentId: filter.residentId,
      ...(filter.activeOn && {
        startDate: { lte: filter.activeOn },
        endDate: { gte: filter.activeOn },
      }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.stay.findMany({
        where,
        include: STAY_INCLUDE,
        orderBy: [{ startDate: 'desc' }, { id: 'asc' }],
        ...toSkipTake(pagination),
      }),
      this.prisma.stay.count({ where }),
    ]);
    return { items, total };
  }

  findById(id: string, db: Tx = this.prisma): Promise<StayRow | null> {
    return db.stay.findUnique({ where: { id }, include: STAY_INCLUDE });
  }

  async residentExists(id: string, db: Tx): Promise<boolean> {
    return (await db.resident.count({ where: { id } })) > 0;
  }

  /** Có đăng ký khác của cùng nhân khẩu chồng lên khoảng [startDate, endDate] không. */
  async hasOverlap(
    residentId: string,
    startDate: Date,
    endDate: Date,
    excludeId: string | undefined,
    db: Tx,
  ): Promise<boolean> {
    const count = await db.stay.count({
      where: {
        residentId,
        id: excludeId ? { not: excludeId } : undefined,
        startDate: { lte: endDate },
        endDate: { gte: startDate },
      },
    });
    return count > 0;
  }

  create(data: StayData, db: Tx): Promise<StayRow> {
    return db.stay.create({ data, include: STAY_INCLUDE });
  }

  update(id: string, data: StayData, db: Tx): Promise<StayRow> {
    return db.stay.update({ where: { id }, data, include: STAY_INCLUDE });
  }

  async delete(id: string, db: Tx): Promise<void> {
    await db.stay.delete({ where: { id } });
  }
}
