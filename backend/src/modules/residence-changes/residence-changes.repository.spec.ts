import { ResidenceChangesRepository } from './residence-changes.repository.js';

describe('ResidenceChangesRepository.list', () => {
  const findMany = vi.fn();
  const count = vi.fn();
  const prisma = {
    residenceChange: { findMany, count },
    user: { findMany: vi.fn().mockResolvedValue([]) },
    $transaction: vi.fn(async (queries: Promise<unknown>[]) =>
      Promise.all(queries),
    ),
  };
  const repo = new ResidenceChangesRepository(prisma as never);
  const HOUSEHOLD_ID = '00000000-0000-4000-8000-000000000010';

  beforeEach(() => {
    vi.clearAllMocks();
    findMany.mockResolvedValue([]);
    count.mockResolvedValue(0);
  });

  it('filters by kind and record only, with no filter returning everything', async () => {
    await repo.list({ page: 1, pageSize: 20 });
    expect(findMany.mock.calls[0][0].where).toEqual({
      kind: undefined,
      recordId: undefined,
    });
  });

  it("includes the members' changes in a household's history", async () => {
    await repo.list({
      kind: 'households',
      recordId: HOUSEHOLD_ID,
      page: 1,
      pageSize: 20,
    });
    expect(findMany.mock.calls[0][0].where.OR).toEqual([
      { kind: 'households', recordId: HOUSEHOLD_ID },
      {
        kind: 'residents',
        before: { path: ['householdId'], equals: HOUSEHOLD_ID },
      },
      {
        kind: 'residents',
        after: { path: ['householdId'], equals: HOUSEHOLD_ID },
      },
    ]);
  });
});
