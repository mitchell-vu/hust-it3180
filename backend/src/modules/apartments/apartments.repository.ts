import { Injectable } from '@nestjs/common';
import type {
  Apartment,
  ApartmentStatus,
  Prisma,
} from '../../generated/prisma/client.js';
import { findIdsByUnaccentSearch } from '../../common/database/unaccent-search.js';
import {
  type PaginationQuery,
  toSkipTake,
} from '../../common/pagination/pagination.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { recordResidenceChange } from '../residence-changes/residence-changes.repository.js';
import { toApartmentResponse } from './apartments.mapper.js';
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

  findById(id: string): Promise<Apartment | null> {
    return this.prisma.apartment.findUnique({ where: { id } });
  }

  create(data: ApartmentData, actorId: string): Promise<Apartment> {
    return this.prisma.$transaction(async (tx) => {
      const created = await tx.apartment.create({ data });
      await recordResidenceChange(tx, {
        kind: 'apartments',
        recordId: created.id,
        actorId,
        after: toApartmentResponse(created),
      });
      return created;
    });
  }

  update(
    id: string,
    data: Partial<ApartmentData>,
    actorId: string,
    validate: (current: Apartment | null) => void,
  ): Promise<Apartment> {
    return this.prisma.$transaction(async (tx) => {
      // Khoá dòng trước khi đọc để hai lần sửa liên tiếp ghi đúng giá trị trước/sau.
      await tx.$queryRaw`SELECT id FROM apartments WHERE id = ${id}::uuid FOR UPDATE`;
      const current = await tx.apartment.findUnique({ where: { id } });
      validate(current);
      const updated = await tx.apartment.update({ where: { id }, data });
      await recordResidenceChange(tx, {
        kind: 'apartments',
        recordId: id,
        actorId,
        before: current ? toApartmentResponse(current) : undefined,
        after: toApartmentResponse(updated),
      });
      return updated;
    });
  }

  async delete(id: string, actorId: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const deleted = await tx.apartment.delete({ where: { id } });
      await recordResidenceChange(tx, {
        kind: 'apartments',
        recordId: id,
        actorId,
        before: toApartmentResponse(deleted),
      });
    });
  }
}
