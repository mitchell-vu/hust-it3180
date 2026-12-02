import { Injectable } from '@nestjs/common';
import type {
  Apartment,
  ApartmentStatus,
  Prisma,
} from '../../generated/prisma/client.js';
import type { Tx } from '../../common/database/transaction.js';
import { findIdsByUnaccentSearch } from '../../common/database/unaccent-search.js';
import {
  type PaginationQuery,
  toSkipTake,
} from '../../common/pagination/pagination.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { APARTMENT_SORT_FIELDS } from './apartments.schemas.js';

export interface ApartmentListFilter {
  search?: string;
  status?: ApartmentStatus;
  floor?: number;
}

export interface ApartmentSort {
  sortBy: (typeof APARTMENT_SORT_FIELDS)[number];
  sortOrder: 'asc' | 'desc';
}

export interface ApartmentData {
  code: string;
  floor: number;
  area: number;
  ownerName: string | null;
  ownerPhone: string | null;
  status: ApartmentStatus;
}

@Injectable()
export class ApartmentsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    filter: ApartmentListFilter,
    sort: ApartmentSort,
    pagination: PaginationQuery,
  ): Promise<{ items: Apartment[]; total: number }> {
    const where: Prisma.ApartmentWhereInput = {
      status: filter.status,
      floor: filter.floor,
      // Tìm theo mã căn, tên hoặc SĐT chủ sở hữu, không dấu.
      ...(filter.search && {
        id: {
          in: await findIdsByUnaccentSearch(
            this.prisma,
            'apartments',
            filter.search,
          ),
        },
      }),
    };
    // Thêm id làm khoá phụ để thứ tự ổn định giữa các trang khi giá trị sắp xếp trùng nhau.
    const orderBy: Prisma.ApartmentOrderByWithRelationInput[] = [
      { [sort.sortBy]: sort.sortOrder },
      { id: 'asc' },
    ];
    const [items, total] = await this.prisma.$transaction([
      this.prisma.apartment.findMany({
        where,
        orderBy,
        ...toSkipTake(pagination),
      }),
      this.prisma.apartment.count({ where }),
    ]);
    return { items, total };
  }

  /** Chạy `fn` trong một transaction (ghi hồ sơ + lịch sử cùng lúc). */
  transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(fn);
  }

  findById(id: string, db: Tx = this.prisma): Promise<Apartment | null> {
    return db.apartment.findUnique({ where: { id } });
  }

  /** @throws Prisma P2002 khi trùng mã căn. */
  create(data: ApartmentData, db: Tx = this.prisma): Promise<Apartment> {
    return db.apartment.create({ data });
  }

  /** @throws Prisma P2025 khi không tồn tại, P2002 khi trùng mã căn. */
  update(
    id: string,
    data: Partial<ApartmentData>,
    db: Tx = this.prisma,
  ): Promise<Apartment> {
    return db.apartment.update({ where: { id }, data });
  }

  /** @throws Prisma P2025 khi không tồn tại, P2003 khi căn còn hộ khẩu. */
  async delete(id: string, db: Tx = this.prisma): Promise<void> {
    await db.apartment.delete({ where: { id } });
  }
}
