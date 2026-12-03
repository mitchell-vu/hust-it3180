import { statementFilterSchema } from './reports.schemas.js';
import { ReportsService } from './reports.service.js';

const APARTMENT_ID = '00000000-0000-4000-8000-000000000001';

describe('statement filter', () => {
  it('accepts a period range and refuses a reversed one', () => {
    expect(
      statementFilterSchema.safeParse({
        fromPeriod: '2026-01',
        toPeriod: '2026-12',
      }).success,
    ).toBe(true);
    const reversed = statementFilterSchema.safeParse({
      fromPeriod: '2026-12',
      toPeriod: '2026-01',
    });
    expect(reversed.error?.issues[0]?.path).toEqual(['toPeriod']);
    expect(
      statementFilterSchema.safeParse({ fromPeriod: '2026-13' }).success,
    ).toBe(false);
  });
});

describe('ReportsService.statement', () => {
  const prisma = {
    fee: { findMany: vi.fn() },
    feePayment: { findMany: vi.fn(), groupBy: vi.fn() },
  };
  const service = new ReportsService(prisma as never);
  const whereOfLastQuery = () =>
    (prisma.fee.findMany.mock.lastCall![0] as { where: unknown }).where;

  beforeEach(() => {
    vi.clearAllMocks();
    prisma.fee.findMany.mockResolvedValue([]);
    prisma.feePayment.findMany.mockResolvedValue([]);
  });

  it('filters the fees of the apartment by the period range', async () => {
    await service.statement(APARTMENT_ID, {
      fromPeriod: '2026-01',
      toPeriod: '2026-06',
      type: 'service',
    });
    expect(whereOfLastQuery()).toEqual({
      period: { gte: '2026-01', lte: '2026-06' },
      type: 'service',
      charges: { some: { apartmentId: APARTMENT_ID } },
    });
  });

  it('keeps an open-ended range and prefers a single period', async () => {
    await service.statement(APARTMENT_ID, { fromPeriod: '2026-03' });
    expect(whereOfLastQuery()).toMatchObject({
      period: { gte: '2026-03', lte: undefined },
    });
    await service.statement(APARTMENT_ID, {
      period: '2026-05',
      fromPeriod: '2026-01',
    });
    expect(whereOfLastQuery()).toMatchObject({ period: '2026-05' });
  });

  it('returns empty totals when nothing matches', async () => {
    await expect(
      service.statement(APARTMENT_ID, { fromPeriod: '2030-01' }),
    ).resolves.toEqual({
      totals: { due: 0, paid: 0, remaining: 0 },
      items: [],
    });
  });
});

describe('ReportsService.payments', () => {
  const prisma = {
    feePayment: { findMany: vi.fn() },
    user: { findMany: vi.fn() },
  };
  const service = new ReportsService(prisma as never);
  const fee = (type: string) => ({
    id: '00000000-0000-4000-8000-000000000100',
    name: 'Phí',
    type,
    period: '2026-11',
    rate: 5000,
    parkingMotorbikeRate: null,
    parkingCarRate: null,
    dueDate: new Date('2026-11-30T00:00:00Z'),
    description: null,
    createdAt: new Date('2026-11-01T00:00:00Z'),
  });
  const payment = (
    id: string,
    amount: number,
    paidAt: string,
    extra: Record<string, unknown> = {},
  ) => ({
    id,
    receiptNo: 1,
    chargeId: 'c',
    amount,
    payerName: 'An',
    note: null,
    paidAt: new Date(paidAt),
    collectedById: 'u1',
    source: 'manual',
    voidedAt: null,
    voidReason: null,
    voidedById: null,
    charge: {
      apartmentId: APARTMENT_ID,
      feeId: 'f',
      apartmentCode: '1203',
      householdCode: 'HK1',
      fee: fee('service'),
    },
    ...extra,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    prisma.user.findMany.mockResolvedValue([{ id: 'u1', name: 'Kế toán' }]);
  });

  it('queries whole days in Vietnam time and filters by fee type', async () => {
    prisma.feePayment.findMany.mockResolvedValue([]);
    await service.payments({
      from: '2026-11-01',
      to: '2026-11-30',
      type: 'water',
    });
    expect(prisma.feePayment.findMany.mock.lastCall![0].where).toEqual({
      paidAt: {
        gte: new Date('2026-10-31T17:00:00.000Z'),
        lt: new Date('2026-11-30T17:00:00.000Z'),
      },
      charge: { fee: { type: 'water' } },
    });
  });

  it('totals valid payments by Vietnam day, type and collector', async () => {
    prisma.feePayment.findMany.mockResolvedValue([
      // 23:30 ngày 1/11 giờ Việt Nam
      payment('p1', 100_000, '2026-11-01T16:30:00Z'),
      // 00:30 ngày 2/11 giờ Việt Nam
      payment('p2', 50_000, '2026-11-01T17:30:00Z', {
        collectedById: null,
        source: 'online',
      }),
      payment('p3', 70_000, '2026-11-02T03:00:00Z', {
        voidedAt: new Date('2026-11-02T04:00:00Z'),
        voidReason: 'Nhầm',
      }),
    ]);
    const report = await service.payments({
      from: '2026-11-01',
      to: '2026-11-02',
    });
    expect(report.totals).toEqual({ amount: 150_000, count: 2, voided: 1 });
    expect(report.byDay).toEqual([
      { date: '2026-11-01', amount: 100_000, count: 1 },
      { date: '2026-11-02', amount: 50_000, count: 1 },
    ]);
    expect(report.byType).toEqual([
      { type: 'service', amount: 150_000, count: 2 },
    ]);
    expect(report.byCollector).toEqual([
      { collectedByName: 'Kế toán', amount: 100_000, count: 1 },
      { collectedByName: null, amount: 50_000, count: 1 },
    ]);
    // Mới nhất trước, gồm cả giao dịch đã huỷ.
    expect(report.items.map((item) => item.id)).toEqual(['p3', 'p2', 'p1']);
  });

  it('refuses a reversed or too long range', async () => {
    const { paymentReportFilterSchema } = await import('./reports.schemas.js');
    expect(
      paymentReportFilterSchema.safeParse({
        from: '2026-11-02',
        to: '2026-11-01',
      }).success,
    ).toBe(false);
    expect(
      paymentReportFilterSchema.safeParse({
        from: '2025-01-01',
        to: '2026-11-01',
      }).success,
    ).toBe(false);
  });
});
