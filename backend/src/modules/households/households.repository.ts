import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { type Tx } from '../../common/database/transaction.js';
import { findIdsByUnaccentSearch } from '../../common/database/unaccent-search.js';
import {
  type PaginationQuery,
  toSkipTake,
} from '../../common/pagination/pagination.js';
import { PrismaService } from '../../prisma/prisma.service.js';

/** Kèm mã căn, tên chủ hộ và số thành viên đang cư trú, để response không phải hỏi thêm. */
export const HOUSEHOLD_INCLUDE = {
  apartment: { select: { code: true } },
  head: { select: { name: true } },
  _count: { select: { members: { where: { status: 'active' } } } },
} as const satisfies Prisma.HouseholdInclude;

export type HouseholdRow = Prisma.HouseholdGetPayload<{
  include: typeof HOUSEHOLD_INCLUDE;
}>;

export interface HouseholdData {
  code: string;
  apartmentId: string;
  headId: string | null;
}

@Injectable()
export class HouseholdsRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(fn);
  }

  async list(
    filter: { search?: string; apartmentId?: string },
    pagination: PaginationQuery,
  ): Promise<{ items: HouseholdRow[]; total: number }> {
    const where: Prisma.HouseholdWhereInput = {
      apartmentId: filter.apartmentId,
      ...(filter.search && {
        id: {
          in: await findIdsByUnaccentSearch(
            this.prisma,
            'households',
            filter.search,
          ),
        },
      }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.household.findMany({
        where,
        include: HOUSEHOLD_INCLUDE,
        orderBy: [{ code: 'asc' }, { id: 'asc' }],
        ...toSkipTake(pagination),
      }),
      this.prisma.household.count({ where }),
    ]);
    return { items, total };
  }

  findById(id: string, db: Tx = this.prisma): Promise<HouseholdRow | null> {
    return db.household.findUnique({
      where: { id },
      include: HOUSEHOLD_INCLUDE,
    });
  }

  async apartmentExists(id: string, db: Tx): Promise<boolean> {
    return (await db.apartment.count({ where: { id } })) > 0;
  }

  /** @throws Prisma P2002 khi trùng mã hộ. */
  create(data: HouseholdData, db: Tx): Promise<HouseholdRow> {
    return db.household.create({ data, include: HOUSEHOLD_INCLUDE });
  }

  /** @throws Prisma P2002 khi trùng mã hộ. */
  update(
    id: string,
    data: Partial<HouseholdData>,
    db: Tx,
  ): Promise<HouseholdRow> {
    return db.household.update({
      where: { id },
      data,
      include: HOUSEHOLD_INCLUDE,
    });
  }

  /** @throws Prisma P2003 khi hộ còn nhân khẩu. */
  async delete(id: string, db: Tx): Promise<void> {
    await db.household.delete({ where: { id } });
  }
}
