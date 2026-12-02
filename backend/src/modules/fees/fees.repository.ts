import { Injectable } from '@nestjs/common';
import type { FeeType, Prisma } from '../../generated/prisma/client.js';
import type { Tx } from '../../common/database/transaction.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { computeDue, loadLedger, type LedgerFee } from './fee-ledger.js';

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
}

@Injectable()
export class FeesRepository {
  constructor(private readonly prisma: PrismaService) {}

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
