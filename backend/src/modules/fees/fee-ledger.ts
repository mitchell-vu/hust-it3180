import type { FeeType, Prisma } from '../../generated/prisma/client.js';
import type { Tx } from '../../common/database/transaction.js';

/**
 * Sổ thu của các đợt: mỗi căn hộ trong đợt đã thu bao nhiêu, còn bao nhiêu, đã xong chưa, có quá hạn không.
 * Dùng chung cho màn thu phí (module fees) và thống kê (module reports), để hai nơi luôn ra cùng con số.
 */

export interface LedgerRow {
  chargeId: string;
  apartmentId: string;
  apartmentCode: string;
  householdCode: string | null;
  ownerName: string | null;
  area: number;
  due: number;
  /** Phí gửi xe: số xe tính phí của căn trong kỳ. */
  vehicles: { motorbike: number; car: number } | null;
  /** Tổng các giao dịch chưa bị huỷ. */
  paid: number;
  remaining: number;
  /** Phí bắt buộc: đã nộp đủ. Đóng góp: đã đóng góp (bất kỳ số tiền nào). */
  completed: boolean;
  /** Phí bắt buộc chưa nộp đủ mà đã qua hạn. Đóng góp không bao giờ quá hạn. */
  overdue: boolean;
}

export interface LedgerFee {
  id: string;
  name: string;
  type: FeeType;
  period: string;
  rate: number;
  parkingMotorbikeRate: number | null;
  parkingCarRate: number | null;
  dueDate: Date;
  description: string | null;
  createdAt: Date;
  /** Số giao dịch, kể cả đã huỷ: đợt đã có giao dịch thì bị khoá đơn giá / loại / kỳ và không xoá được. */
  paymentCount: number;
  rows: LedgerRow[];
}

export interface LedgerSummary {
  due: number;
  paid: number;
  remaining: number;
  completed: number;
  overdue: number;
  count: number;
}

/** Số phải thu của một căn: phí bắt buộc = diện tích × đơn giá, làm tròn đến đồng; đóng góp = 0. */
export const computeDue = (
  type: FeeType,
  rate: number,
  area: number,
): number => (type === 'contribution' ? 0 : Math.round(area * rate));

export const toLedgerRow = (
  fee: { type: FeeType; dueDate: Date },
  charge: Omit<LedgerRow, 'paid' | 'remaining' | 'completed' | 'overdue'>,
  paid: number,
  today: Date,
): LedgerRow => {
  const completed = fee.type === 'contribution' ? paid > 0 : paid >= charge.due;
  return {
    ...charge,
    paid,
    remaining: Math.max(0, charge.due - paid),
    completed,
    overdue: fee.type !== 'contribution' && !completed && today > fee.dueDate,
  };
};

export const summarize = (rows: LedgerRow[]): LedgerSummary =>
  rows.reduce(
    (total, row) => ({
      due: total.due + row.due,
      paid: total.paid + row.paid,
      remaining: total.remaining + row.remaining,
      completed: total.completed + Number(row.completed),
      overdue: total.overdue + Number(row.overdue),
      count: total.count + 1,
    }),
    { due: 0, paid: 0, remaining: 0, completed: 0, overdue: 0, count: 0 },
  );

/** Tải các đợt thu thoả `where` cùng sổ thu đã tính sẵn. Ba câu truy vấn, không phụ thuộc số đợt. */
export const loadLedger = async (
  db: Tx,
  where: Prisma.FeeWhereInput,
  today: Date,
): Promise<LedgerFee[]> => {
  const fees = await db.fee.findMany({
    where,
    include: {
      charges: { orderBy: [{ apartmentCode: 'asc' }, { id: 'asc' }] },
    },
    orderBy: [{ period: 'desc' }, { type: 'asc' }, { createdAt: 'desc' }],
  });
  const chargeIds = fees.flatMap((fee) =>
    fee.charges.map((charge) => charge.id),
  );
  const [paidSums, paymentCounts] = chargeIds.length
    ? await Promise.all([
        db.feePayment.groupBy({
          by: ['chargeId'],
          where: { chargeId: { in: chargeIds }, voidedAt: null },
          _sum: { amount: true },
        }),
        db.feePayment.groupBy({
          by: ['chargeId'],
          where: { chargeId: { in: chargeIds } },
          _count: { _all: true },
        }),
      ])
    : [[], []];
  const paidByCharge = new Map(
    paidSums.map((item) => [item.chargeId, item._sum.amount ?? 0]),
  );
  const countByCharge = new Map(
    paymentCounts.map((item) => [item.chargeId, item._count._all]),
  );

  return fees.map(({ charges, ...fee }) => ({
    ...fee,
    paymentCount: charges.reduce(
      (total, charge) => total + (countByCharge.get(charge.id) ?? 0),
      0,
    ),
    rows: charges.map((charge) =>
      toLedgerRow(
        fee,
        {
          chargeId: charge.id,
          apartmentId: charge.apartmentId,
          apartmentCode: charge.apartmentCode,
          householdCode: charge.householdCode,
          ownerName: charge.ownerName,
          area: charge.area.toNumber(),
          due: charge.due,
          vehicles:
            charge.motorbikeCount === null && charge.carCount === null
              ? null
              : {
                  motorbike: charge.motorbikeCount ?? 0,
                  car: charge.carCount ?? 0,
                },
        },
        paidByCharge.get(charge.id) ?? 0,
        today,
      ),
    ),
  }));
};
