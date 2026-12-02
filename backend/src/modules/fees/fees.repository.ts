import { Injectable } from '@nestjs/common';
import type { FeeType, Prisma } from '../../generated/prisma/client.js';
import type { Tx } from '../../common/database/transaction.js';
import { findIdsByUnaccentSearch } from '../../common/database/unaccent-search.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { computeDue, loadLedger, type LedgerFee } from './fee-ledger.js';
import { DEFAULT_PARKING_RATES } from './fees.schemas.js';

export const PAYMENT_INCLUDE = {
  charge: { select: { apartmentId: true, feeId: true } },
} as const satisfies Prisma.FeePaymentInclude;
export type PaymentRow = Prisma.FeePaymentGetPayload<{
  include: typeof PAYMENT_INCLUDE;
}>;

export interface FeeData {
  name: string;
  type: FeeType;
  period: string;
  rate: number;
  dueDate: Date;
  description: string | null;
  /** Chỉ phí gửi xe: đơn giá chụp lại lúc lập đợt. */
  parkingMotorbikeRate?: number | null;
  parkingCarRate?: number | null;
}

/** Ngày đầu và cuối của kỳ `YYYY-MM` (dạng nửa đêm UTC như cột DATE). */
export const periodBounds = (period: string) => {
  const [year, month] = period.split('-').map(Number);
  return {
    first: new Date(Date.UTC(year!, month! - 1, 1)),
    last: new Date(Date.UTC(year!, month!, 0)),
  };
};

@Injectable()
export class FeesRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Id các đợt thu có tên chứa `term`, không phân biệt hoa thường và không dấu ("dien" khớp "Điện"). */
  searchIds(term: string): Promise<string[]> {
    return findIdsByUnaccentSearch(this.prisma, 'fees', term);
  }

  transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(fn);
  }

  ledger(
    where: Prisma.FeeWhereInput,
    today: Date,
    db: Tx = this.prisma,
  ): Promise<LedgerFee[]> {
    return loadLedger(db, where, today);
  }

  findById(id: string, db: Tx = this.prisma) {
    return db.fee.findUnique({ where: { id } });
  }

  paymentsOf(feeId: string, db: Tx = this.prisma): Promise<PaymentRow[]> {
    return db.feePayment.findMany({
      where: { charge: { feeId } },
      include: PAYMENT_INCLUDE,
      orderBy: [{ paidAt: 'asc' }, { id: 'asc' }],
    });
  }

  async paymentCount(feeId: string, db: Tx): Promise<number> {
    return db.feePayment.count({ where: { charge: { feeId } } });
  }

  /**
   * Khoá theo (loại, kỳ) trong transaction: hai request cùng lập "phí dịch vụ tháng 11" chạy lần lượt,
   * nên không thể cùng lọt qua kiểm tra trùng kỳ (chưa có dòng nào để `FOR UPDATE`).
   */
  async lockTypePeriod(type: FeeType, period: string, db: Tx): Promise<void> {
    // $executeRaw: hàm trả về void, $queryRaw không đọc được kiểu đó.
    await db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`fee:${type}:${period}`}))`;
  }

  async periodTaken(
    type: FeeType,
    period: string,
    excludeId: string | undefined,
    db: Tx,
  ): Promise<boolean> {
    const count = await db.fee.count({
      where: { type, period, id: excludeId ? { not: excludeId } : undefined },
    });
    return count > 0;
  }

  /** Căn hộ để lập dòng phải thu, kèm mã hộ khẩu (hộ đầu tiên theo mã nếu căn có nhiều hộ). */
  apartmentsForCharges(excludeIds: string[], db: Tx) {
    return db.apartment.findMany({
      where: excludeIds.length ? { id: { notIn: excludeIds } } : undefined,
      select: {
        id: true,
        code: true,
        area: true,
        ownerName: true,
        households: {
          select: { code: true },
          orderBy: { code: 'asc' },
          take: 1,
        },
      },
      orderBy: { code: 'asc' },
    });
  }

  async createCharges(
    feeId: string,
    fee: { type: FeeType; rate: number },
    apartments: Awaited<ReturnType<FeesRepository['apartmentsForCharges']>>,
    db: Tx,
  ): Promise<number> {
    const { count } = await db.feeCharge.createMany({
      data: apartments.map((apartment) => ({
        feeId,
        apartmentId: apartment.id,
        apartmentCode: apartment.code,
        householdCode: apartment.households[0]?.code ?? null,
        ownerName: apartment.ownerName,
        area: apartment.area,
        due: computeDue(fee.type, fee.rate, apartment.area.toNumber()),
      })),
      // Hai lượt "bổ sung căn hộ" chạy cùng lúc không thêm trùng một căn (unique fee_id + apartment_id).
      skipDuplicates: true,
    });
    return count;
  }

  /**
   * Căn có phương tiện gửi trong kỳ, kèm số xe máy / ô tô. Tính **tròn tháng**: xe bắt đầu gửi trước cuối
   * tháng và chưa ngừng gửi trước đầu tháng thì tính cả tháng.
   */
  async apartmentsForParking(period: string, excludeIds: string[], db: Tx) {
    const { first, last } = periodBounds(period);
    const vehicles = await db.vehicle.findMany({
      where: {
        startDate: { lte: last },
        OR: [{ endDate: null }, { endDate: { gte: first } }],
        ...(excludeIds.length && { apartmentId: { notIn: excludeIds } }),
      },
      select: { apartmentId: true, type: true },
    });
    const counts = new Map<string, { motorbike: number; car: number }>();
    for (const { apartmentId, type } of vehicles) {
      const count = counts.get(apartmentId) ?? { motorbike: 0, car: 0 };
      count[type] += 1;
      counts.set(apartmentId, count);
    }
    if (!counts.size) return [];
    const apartments = await db.apartment.findMany({
      where: { id: { in: [...counts.keys()] } },
      select: {
        id: true,
        code: true,
        area: true,
        ownerName: true,
        households: {
          select: { code: true },
          orderBy: { code: 'asc' },
          take: 1,
        },
      },
      orderBy: { code: 'asc' },
    });
    return apartments.map((apartment) => ({
      ...apartment,
      vehicles: counts.get(apartment.id)!,
    }));
  }

  /** Phí gửi xe: số phải thu = số xe máy × đơn giá xe máy + số ô tô × đơn giá ô tô. */
  async createParkingCharges(
    feeId: string,
    rates: { motorbike: number; car: number },
    apartments: Awaited<ReturnType<FeesRepository['apartmentsForParking']>>,
    db: Tx,
  ): Promise<number> {
    const { count } = await db.feeCharge.createMany({
      data: apartments.map((apartment) => ({
        feeId,
        apartmentId: apartment.id,
        apartmentCode: apartment.code,
        householdCode: apartment.households[0]?.code ?? null,
        ownerName: apartment.ownerName,
        area: apartment.area,
        due:
          apartment.vehicles.motorbike * rates.motorbike +
          apartment.vehicles.car * rates.car,
        motorbikeCount: apartment.vehicles.motorbike,
        carCount: apartment.vehicles.car,
      })),
      skipDuplicates: true,
    });
    return count;
  }

  /** Dòng phải thu của đợt kèm số đã nộp (chưa huỷ) và số giao dịch; khoá các dòng để không đổi khi đang thu tiền. */
  async chargesForUpdate(feeId: string, db: Tx) {
    await db.$executeRaw`SELECT 1 FROM fee_charges WHERE fee_id = ${feeId}::uuid FOR UPDATE`;
    const charges = await db.feeCharge.findMany({
      where: { feeId },
      include: { payments: { select: { amount: true, voidedAt: true } } },
    });
    return charges.map(({ payments, ...charge }) => ({
      ...charge,
      paid: payments
        .filter((payment) => !payment.voidedAt)
        .reduce((sum, payment) => sum + payment.amount, 0),
      paymentCount: payments.length,
    }));
  }

  /** Căn hộ hiện có (để chụp mã căn, hộ khẩu, chủ sở hữu, diện tích vào dòng phải thu). */
  apartmentsByIds(ids: string[], db: Tx) {
    return db.apartment.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        code: true,
        area: true,
        ownerName: true,
        households: {
          select: { code: true },
          orderBy: { code: 'asc' },
          take: 1,
        },
      },
    });
  }

  async deleteChargesByIds(ids: string[], db: Tx): Promise<void> {
    if (ids.length)
      await db.feeCharge.deleteMany({ where: { id: { in: ids } } });
  }

  async setChargeDue(
    id: string,
    data: {
      due: number;
      apartmentCode: string;
      householdCode: string | null;
      ownerName: string | null;
      area: Prisma.Decimal;
    },
    db: Tx,
  ): Promise<void> {
    await db.feeCharge.update({ where: { id }, data });
  }

  async createUtilityCharges(
    feeId: string,
    rows: {
      apartment: Awaited<ReturnType<FeesRepository['apartmentsByIds']>>[number];
      due: number;
    }[],
    db: Tx,
  ): Promise<void> {
    if (!rows.length) return;
    await db.feeCharge.createMany({
      data: rows.map(({ apartment, due }) => ({
        feeId,
        apartmentId: apartment.id,
        apartmentCode: apartment.code,
        householdCode: apartment.households[0]?.code ?? null,
        ownerName: apartment.ownerName,
        area: apartment.area,
        due,
      })),
    });
  }

  /** Xoá mọi dòng phải thu của đợt (chỉ dùng khi đợt chưa có giao dịch, để lập lại). */
  async deleteCharges(feeId: string, db: Tx): Promise<void> {
    await db.feeCharge.deleteMany({ where: { feeId } });
  }

  async getParkingRates(
    db: Tx = this.prisma,
  ): Promise<{ motorbike: number; car: number }> {
    const row = await db.parkingRate.findUnique({ where: { id: 1 } });
    return row
      ? { motorbike: row.motorbike, car: row.car }
      : DEFAULT_PARKING_RATES;
  }

  async saveParkingRates(
    rates: { motorbike: number; car: number },
    updatedById: string,
  ) {
    const row = await this.prisma.parkingRate.upsert({
      where: { id: 1 },
      create: { id: 1, ...rates, updatedById },
      update: { ...rates, updatedById },
    });
    return { motorbike: row.motorbike, car: row.car };
  }

  async chargedApartmentIds(feeId: string, db: Tx): Promise<string[]> {
    const rows = await db.feeCharge.findMany({
      where: { feeId },
      select: { apartmentId: true },
    });
    return rows.map((row) => row.apartmentId);
  }

  createFee(data: FeeData, createdById: string, db: Tx) {
    return db.fee.create({ data: { ...data, createdById } });
  }

  updateFee(id: string, data: Partial<FeeData>, db: Tx) {
    return db.fee.update({ where: { id }, data });
  }

  /** Tính lại số phải thu khi đổi đơn giá / loại (chỉ khi đợt chưa có giao dịch). Cùng quy tắc với computeDue. */
  async recalculateDues(
    feeId: string,
    type: FeeType,
    rate: number,
    db: Tx,
  ): Promise<void> {
    await db.$executeRaw`
      UPDATE fee_charges
      SET due = CASE WHEN ${type} = 'contribution' THEN 0 ELSE ROUND(area * ${rate})::int END
      WHERE fee_id = ${feeId}::uuid`;
  }

  async deleteFee(id: string, db: Tx): Promise<void> {
    await db.fee.delete({ where: { id } });
  }

  findCharge(feeId: string, apartmentId: string, db: Tx) {
    return db.feeCharge.findUnique({
      where: { feeId_apartmentId: { feeId, apartmentId } },
    });
  }

  async paidForCharge(chargeId: string, db: Tx): Promise<number> {
    const result = await db.feePayment.aggregate({
      where: { chargeId, voidedAt: null },
      _sum: { amount: true },
    });
    return result._sum.amount ?? 0;
  }

  createPayment(
    data: {
      chargeId: string;
      amount: number;
      payerName: string;
      note: string | null;
      collectedById: string;
    },
    db: Tx,
  ): Promise<PaymentRow> {
    return db.feePayment.create({ data, include: PAYMENT_INCLUDE });
  }

  /** Giao dịch kèm dòng phải thu, đợt thu và tên người thu / người huỷ, để lập biên lai. */
  async findReceipt(id: string) {
    const payment = await this.prisma.feePayment.findUnique({
      where: { id },
      include: { charge: { include: { fee: true } } },
    });
    if (!payment) return null;
    const userIds = [payment.collectedById, payment.voidedById].filter(
      (userId): userId is string => !!userId,
    );
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true },
    });
    const nameOf = (userId: string | null) =>
      users.find((user) => user.id === userId)?.name ?? null;
    return {
      payment,
      collectedByName: nameOf(payment.collectedById),
      voidedByName: nameOf(payment.voidedById),
    };
  }

  findPayment(id: string, db: Tx): Promise<PaymentRow | null> {
    return db.feePayment.findUnique({
      where: { id },
      include: PAYMENT_INCLUDE,
    });
  }

  /** Huỷ trong một câu UPDATE có điều kiện: hai lượt huỷ cùng lúc thì chỉ một lượt có hiệu lực. */
  async voidPayment(
    id: string,
    reason: string,
    voidedById: string,
    db: Tx,
  ): Promise<boolean> {
    const { count } = await db.feePayment.updateMany({
      where: { id, voidedAt: null },
      data: { voidedAt: new Date(), voidReason: reason, voidedById },
    });
    return count === 1;
  }
}
