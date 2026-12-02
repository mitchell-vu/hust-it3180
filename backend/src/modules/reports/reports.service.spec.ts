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
