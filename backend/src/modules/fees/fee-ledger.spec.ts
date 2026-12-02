import { computeDue, summarize, toLedgerRow } from './fee-ledger.js';

const charge = {
  chargeId: 'c',
  apartmentId: 'a',
  apartmentCode: '0601',
  householdCode: 'HK-001',
  ownerName: 'An',
  area: 72.5,
  due: 725000,
  vehicles: null,
};
const day = (value: string) => new Date(`${value}T00:00:00.000Z`);

describe('fee ledger', () => {
  it('computes dues as area × rate rounded to the đồng, and 0 for contributions', () => {
    expect(computeDue('service', 9500, 72.5)).toBe(688750);
    expect(computeDue('service', 3333, 64.55)).toBe(215145); // 215145.15 → 215145
    expect(computeDue('contribution', 100000, 72.5)).toBe(0);
  });

  it('marks a mandatory fee completed only when fully paid, and overdue after the due date', () => {
    const fee = { type: 'service' as const, dueDate: day('2026-12-15') };
    expect(toLedgerRow(fee, charge, 300000, day('2026-12-15'))).toMatchObject({
      remaining: 425000,
      completed: false,
      overdue: false,
    });
    expect(toLedgerRow(fee, charge, 300000, day('2026-12-16'))).toMatchObject({
      overdue: true,
    });
    expect(toLedgerRow(fee, charge, 725000, day('2026-12-16'))).toMatchObject({
      remaining: 0,
      completed: true,
      overdue: false,
    });
  });

  it('treats any contribution as completed and never overdue', () => {
    const fee = { type: 'contribution' as const, dueDate: day('2026-10-31') };
    const nothing = toLedgerRow(
      fee,
      { ...charge, due: 0 },
      0,
      day('2026-12-01'),
    );
    expect(nothing).toMatchObject({
      completed: false,
      overdue: false,
      remaining: 0,
    });
    expect(
      toLedgerRow(fee, { ...charge, due: 0 }, 150000, day('2026-12-01')),
    ).toMatchObject({ completed: true });
  });

  it('summarizes rows', () => {
    const fee = { type: 'service' as const, dueDate: day('2026-12-15') };
    const rows = [
      toLedgerRow(fee, charge, 725000, day('2026-12-20')),
      toLedgerRow(fee, charge, 0, day('2026-12-20')),
    ];
    expect(summarize(rows)).toEqual({
      due: 1450000,
      paid: 725000,
      remaining: 725000,
      completed: 1,
      overdue: 1,
      count: 2,
    });
  });
});
