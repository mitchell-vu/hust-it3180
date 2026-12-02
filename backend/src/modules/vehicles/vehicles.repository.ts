import { Injectable } from '@nestjs/common';
import type { Prisma, VehicleType } from '../../generated/prisma/client.js';
import { type Tx } from '../../common/database/transaction.js';
import { findIdsByUnaccentSearch } from '../../common/database/unaccent-search.js';
import {
  type PaginationQuery,
  toSkipTake,
} from '../../common/pagination/pagination.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { normalizePlate } from './vehicles.schemas.js';

export const VEHICLE_INCLUDE = {
  apartment: { select: { code: true } },
} as const satisfies Prisma.VehicleInclude;
export type VehicleRow = Prisma.VehicleGetPayload<{
  include: typeof VEHICLE_INCLUDE;
}>;

export interface VehicleData {
  plate: string;
  type: VehicleType;
  apartmentId: string;
  ownerName: string | null;
  startDate: Date;
  endDate: Date | null;
}

@Injectable()
export class VehiclesRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(fn);
  }

  async list(
    filter: {
      search?: string;
      apartmentId?: string;
      type?: VehicleType;
      activeOn?: Date;
    },
    pagination: PaginationQuery,
  ): Promise<{ items: VehicleRow[]; total: number }> {
    const where: Prisma.VehicleWhereInput = {
      apartmentId: filter.apartmentId,
      type: filter.type,
      ...(filter.activeOn && {
        OR: [{ endDate: null }, { endDate: { gte: filter.activeOn } }],
      }),
      ...(filter.search && {
        id: {
          in: await findIdsByUnaccentSearch(
            this.prisma,
            'vehicles',
            normalizePlate(filter.search) || filter.search,
          ),
        },
      }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.vehicle.findMany({
        where,
        include: VEHICLE_INCLUDE,
        orderBy: [
          { apartment: { code: 'asc' } },
          { startDate: 'asc' },
          { id: 'asc' },
        ],
        ...toSkipTake(pagination),
      }),
      this.prisma.vehicle.count({ where }),
    ]);
    return { items, total };
  }

  findById(id: string, db: Tx = this.prisma): Promise<VehicleRow | null> {
    return db.vehicle.findUnique({ where: { id }, include: VEHICLE_INCLUDE });
  }

  async apartmentExists(id: string, db: Tx): Promise<boolean> {
    return (await db.apartment.count({ where: { id } })) > 0;
  }

  /** Khoá theo biển số: hai request đăng ký cùng một biển chạy lần lượt, không cùng lọt qua kiểm tra trùng. */
  async lockPlate(plateKey: string, db: Tx): Promise<void> {
    await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`vehicle:${plateKey}`}))`;
  }

  /** Có xe khác cùng biển số đang gửi (chưa có ngày ngừng) không. */
  async plateInUse(
    plateKey: string,
    excludeId: string | undefined,
    db: Tx,
  ): Promise<boolean> {
    const count = await db.vehicle.count({
      where: {
        plateKey,
        endDate: null,
        id: excludeId ? { not: excludeId } : undefined,
      },
    });
    return count > 0;
  }

  create(data: VehicleData, db: Tx): Promise<VehicleRow> {
    return db.vehicle.create({
      data: { ...data, plateKey: normalizePlate(data.plate) },
      include: VEHICLE_INCLUDE,
    });
  }

  update(id: string, data: VehicleData, db: Tx): Promise<VehicleRow> {
    return db.vehicle.update({
      where: { id },
      data: { ...data, plateKey: normalizePlate(data.plate) },
      include: VEHICLE_INCLUDE,
    });
  }

  async delete(id: string, db: Tx): Promise<void> {
    await db.vehicle.delete({ where: { id } });
  }
}
