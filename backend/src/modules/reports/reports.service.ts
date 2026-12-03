import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { todayInVietnam } from '../../common/validation/validation.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { loadLedger, summarize } from '../fees/fee-ledger.js';
import {
  toChargeResponse,
  toFeeBase,
  toPaymentResponse,
} from '../fees/fees.mapper.js';
import { PAYMENT_INCLUDE } from '../fees/fees.repository.js';
import type {
  DebtReport,
  PaymentReport,
  PaymentReportFilter,
  FeeReport,
  ReportApartments,
  ReportFilter,
  Statement,
  StatementFilter,
} from './reports.schemas.js';

const toWhere = ({ period, type }: ReportFilter): Prisma.FeeWhereInput => ({
  period,
  type,
});

/** Một kỳ cụ thể được ưu tiên; không có thì lọc theo khoảng kỳ (kỳ dạng YYYY-MM nên so sánh chuỗi đúng thứ tự). */
const toStatementWhere = ({
  fromPeriod,
  toPeriod,
  ...filter
}: StatementFilter): Prisma.FeeWhereInput => ({
  ...toWhere(filter),
  ...(!filter.period &&
    (fromPeriod || toPeriod) && {
      period: { gte: fromPeriod, lte: toPeriod },
    }),
});

/** Đầu ngày `date` (YYYY-MM-DD) theo giờ Việt Nam (UTC+7, không đổi giờ theo mùa). */
const startOfVietnamDay = (date: string) => new Date(`${date}T00:00:00+07:00`);
const vietnamDate = (instant: Date) =>
  instant.toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });

/** Cộng dồn số tiền và số giao dịch theo khoá, giữ thứ tự gặp đầu tiên. */
const tally = <K>(entries: { key: K; amount: number }[]) => {
  const totals = new Map<K, { amount: number; count: number }>();
  for (const { key, amount } of entries) {
    const total = totals.get(key) ?? { amount: 0, count: 0 };
    totals.set(key, { amount: total.amount + amount, count: total.count + 1 });
  }
  return [...totals];
};

/**
 * Thống kê thu phí, tính trên cùng sổ thu với màn thu phí (`loadLedger`), nên các con số luôn khớp nhau.
 * Chỉ đọc; trả cả danh sách (số đợt × số căn của một chung cư là nhỏ), màn hình tự phân trang.
 */
@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Tổng hợp theo từng khoản thu và tổng cộng. Đóng góp không có số phải thu nên chỉ cộng vào "đã đóng góp". */
  async fees(filter: ReportFilter): Promise<FeeReport> {
    const ledger = await loadLedger(
      this.prisma,
      toWhere(filter),
      todayInVietnam(),
    );
    const items = ledger.map((fee) => ({
      fee: toFeeBase(fee),
      ...summarize(fee.rows),
    }));
    const totals = items.reduce(
      (total, item) => {
        const contribution = item.fee.type === 'contribution';
        return {
          due: total.due + (contribution ? 0 : item.due),
          paid: total.paid + (contribution ? 0 : item.paid),
          remaining: total.remaining + (contribution ? 0 : item.remaining),
          overdue: total.overdue + item.overdue,
          contributed: total.contributed + (contribution ? item.paid : 0),
        };
      },
      { due: 0, paid: 0, remaining: 0, overdue: 0, contributed: 0 },
    );
    const periods = await this.prisma.fee.findMany({
      distinct: ['period'],
      select: { period: true },
      orderBy: { period: 'desc' },
    });
    return { periods: periods.map((row) => row.period), totals, items };
  }

  /** Các căn còn nợ phí bắt buộc: quá hạn lên đầu, rồi hạn nộp sớm hơn, rồi mã căn. */
  async debts(filter: ReportFilter): Promise<DebtReport> {
    const ledger = await loadLedger(
      this.prisma,
      { ...toWhere(filter), type: filter.type ?? { not: 'contribution' } },
      todayInVietnam(),
    );
    const items = ledger
      .filter((fee) => fee.type !== 'contribution')
      .flatMap((fee) =>
        fee.rows
          .filter((row) => row.remaining > 0)
          .map((row) => ({ ...toChargeResponse(row), fee: toFeeBase(fee) })),
      )
      .sort(
        (a, b) =>
          Number(b.overdue) - Number(a.overdue) ||
          a.fee.dueDate.localeCompare(b.fee.dueDate) ||
          a.apartmentCode.localeCompare(b.apartmentCode),
      );
    return { items };
  }

  /** Các căn đã từng có khoản phải thu (để chọn xem bảng kê), thông tin lấy theo đợt gần nhất. */
  async apartments(): Promise<ReportApartments> {
    const charges = await this.prisma.feeCharge.findMany({
      distinct: ['apartmentId'],
      orderBy: [{ apartmentId: 'asc' }, { createdAt: 'desc' }],
      select: {
        apartmentId: true,
        apartmentCode: true,
        householdCode: true,
        ownerName: true,
      },
    });
    return {
      items: charges.sort((a, b) =>
        a.apartmentCode.localeCompare(b.apartmentCode),
      ),
    };
  }

  /** Bảng kê mọi khoản của một căn hộ: phải thu, đã thu, còn lại và từng giao dịch. */
  async statement(
    apartmentId: string,
    filter: StatementFilter,
  ): Promise<Statement> {
    const ledger = await loadLedger(
      this.prisma,
      { ...toStatementWhere(filter), charges: { some: { apartmentId } } },
      todayInVietnam(),
    );
    const payments = await this.prisma.feePayment.findMany({
      where: {
        charge: { apartmentId, feeId: { in: ledger.map((fee) => fee.id) } },
      },
      include: PAYMENT_INCLUDE,
      orderBy: [{ paidAt: 'asc' }, { id: 'asc' }],
    });
    const items = ledger.flatMap((fee) =>
      fee.rows
        .filter((row) => row.apartmentId === apartmentId)
        .map((row) => ({
          ...toChargeResponse(row),
          fee: toFeeBase(fee),
          payments: payments
            .filter((payment) => payment.charge.feeId === fee.id)
            .map(toPaymentResponse),
        })),
    );
    const mandatory = items.filter((item) => item.fee.type !== 'contribution');
    return {
      totals: {
        due: mandatory.reduce((sum, item) => sum + item.due, 0),
        paid: items.reduce((sum, item) => sum + item.paid, 0),
        remaining: mandatory.reduce((sum, item) => sum + item.remaining, 0),
      },
      items,
    };
  }

  /** Đối soát dòng tiền: giao dịch theo ngày ghi nhận thực tế, tổng theo ngày, loại khoản thu và người thu. */
  async payments(filter: PaymentReportFilter): Promise<PaymentReport> {
    const end = startOfVietnamDay(filter.to);
    end.setUTCDate(end.getUTCDate() + 1);
    const payments = await this.prisma.feePayment.findMany({
      where: {
        paidAt: { gte: startOfVietnamDay(filter.from), lt: end },
        charge: filter.type ? { fee: { type: filter.type } } : undefined,
      },
      include: { charge: { include: { fee: true } } },
      orderBy: [{ paidAt: 'asc' }, { receiptNo: 'asc' }],
    });
    const collectorIds = [
      ...new Set(
        payments.flatMap((payment) =>
          payment.collectedById ? [payment.collectedById] : [],
        ),
      ),
    ];
    const users = collectorIds.length
      ? await this.prisma.user.findMany({
          where: { id: { in: collectorIds } },
          select: { id: true, name: true },
        })
      : [];
    const nameOf = (id: string | null) =>
      users.find((user) => user.id === id)?.name ?? null;

    const items = payments.map((payment) => ({
      ...toPaymentResponse({ ...payment, charge: payment.charge }),
      fee: toFeeBase(payment.charge.fee),
      apartmentCode: payment.charge.apartmentCode,
      householdCode: payment.charge.householdCode,
      collectedByName: nameOf(payment.collectedById),
    }));
    const valid = items.filter((item) => !item.voidedAt);
    return {
      totals: {
        amount: valid.reduce((sum, item) => sum + item.amount, 0),
        count: valid.length,
        voided: items.length - valid.length,
      },
      byDay: tally(
        valid.map((item) => ({
          key: vietnamDate(new Date(item.paidAt)),
          amount: item.amount,
        })),
      ).map(([date, total]) => ({ date, ...total })),
      byType: tally(
        valid.map((item) => ({ key: item.fee.type, amount: item.amount })),
      )
        .map(([type, total]) => ({ type, ...total }))
        .sort((a, b) => b.amount - a.amount),
      byCollector: tally(
        valid.map((item) => ({
          key: item.collectedByName,
          amount: item.amount,
        })),
      )
        .map(([collectedByName, total]) => ({ collectedByName, ...total }))
        .sort((a, b) => b.amount - a.amount),
      items: items.reverse(),
    };
  }
}
