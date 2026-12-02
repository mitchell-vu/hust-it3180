import { Injectable } from '@nestjs/common';
import type {
  Gender,
  Prisma,
  ResidentStatus,
} from '../../generated/prisma/client.js';
import { type Tx } from '../../common/database/transaction.js';
import { findIdsByUnaccentSearch } from '../../common/database/unaccent-search.js';
import {
  type PaginationQuery,
  toSkipTake,
} from '../../common/pagination/pagination.js';
import { PrismaService } from '../../prisma/prisma.service.js';

export const RESIDENT_INCLUDE = {
  household: { select: { code: true } },
  headOf: { select: { id: true } },
} as const satisfies Prisma.ResidentInclude;

export type ResidentRow = Prisma.ResidentGetPayload<{
  include: typeof RESIDENT_INCLUDE;
}>;

export interface ResidentData {
  name: string;
  birthDate: Date;
  gender: Gender;
  identity: string | null;
  phone: string | null;
  email: string | null;
  householdId: string;
  relationship: string | null;
  status: ResidentStatus;
}

@Injectable()
export class ResidentsRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(fn);
  }

  async list(
    filter: { search?: string; householdId?: string; status?: ResidentStatus },
    pagination: PaginationQuery,
  ): Promise<{ items: ResidentRow[]; total: number }> {
    const where: Prisma.ResidentWhereInput = {
      householdId: filter.householdId,
      status: filter.status,
      ...(filter.search && {
        id: {
          in: await findIdsByUnaccentSearch(
            this.prisma,
            'residents',
            filter.search,
          ),
        },
      }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.resident.findMany({
        where,
        include: RESIDENT_INCLUDE,
        orderBy: [
          { household: { code: 'asc' } },
          { birthDate: 'asc' },
          { id: 'asc' },
        ],
        ...toSkipTake(pagination),
      }),
      this.prisma.resident.count({ where }),
    ]);
    return { items, total };
  }

  findById(id: string, db: Tx = this.prisma): Promise<ResidentRow | null> {
    return db.resident.findUnique({ where: { id }, include: RESIDENT_INCLUDE });
  }

  async householdExists(id: string, db: Tx): Promise<boolean> {
    return (await db.household.count({ where: { id } })) > 0;
  }

  /** @throws Prisma P2002 khi trùng CCCD. */
  create(data: ResidentData, db: Tx): Promise<ResidentRow> {
    return db.resident.create({ data, include: RESIDENT_INCLUDE });
  }

  /** @throws Prisma P2002 khi trùng CCCD. */
  update(
    id: string,
    data: Partial<ResidentData>,
    db: Tx,
  ): Promise<ResidentRow> {
    return db.resident.update({
      where: { id },
      data,
      include: RESIDENT_INCLUDE,
    });
  }

  /** @throws Prisma P2003 khi còn đăng ký cư trú hoặc đang là chủ hộ. */
  async delete(id: string, db: Tx): Promise<void> {
    await db.resident.delete({ where: { id } });
  }
}
