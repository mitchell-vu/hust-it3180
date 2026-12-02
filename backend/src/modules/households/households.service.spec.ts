import { Prisma } from '../../generated/prisma/client.js';
import { ErrorCode } from '../../common/errors/error-codes.js';
import { actor, fakeHistory, fakeTx } from '../../testing/fakes.js';
import { HouseholdsService } from './households.service.js';

const HOUSEHOLD_ID = '00000000-0000-4000-8000-000000000010';
const RESIDENT_ID = '00000000-0000-4000-8000-000000000020';
const row = {
  id: HOUSEHOLD_ID,
  code: 'HK-001',
  apartmentId: '00000000-0000-4000-8000-000000000001',
  headId: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
  apartment: { code: '0601' },
  head: null,
  _count: { members: 2 },
};

describe('HouseholdsService', () => {
  const resident = { findUnique: vi.fn() };
  const tx = fakeTx({ resident });
  const repo = {
    transaction: vi.fn(),
    findById: vi.fn(),
    apartmentExists: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };
  const history = fakeHistory();
  const service = new HouseholdsService(repo as never, history as never);

  beforeEach(() => {
    vi.clearAllMocks();
    repo.transaction.mockImplementation((fn: (t: unknown) => unknown) =>
      fn(tx),
    );
    repo.findById.mockResolvedValue(row);
    repo.apartmentExists.mockResolvedValue(true);
  });

  it('maps the row with apartment code, head name and active member count', async () => {
    await expect(service.findOne(HOUSEHOLD_ID)).resolves.toMatchObject({
      apartmentCode: '0601',
      headName: null,
      memberCount: 2,
    });
  });

  it('rejects an unknown apartment with a field error', async () => {
    repo.apartmentExists.mockResolvedValue(false);
    await expect(
      service.create(actor, { code: 'HK-009', apartmentId: row.apartmentId }),
    ).rejects.toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
      errors: { apartmentId: expect.any(String) },
    });
  });

  it.each([
    [
      'a member of another household',
      { householdId: 'other', status: 'active' },
    ],
    ['a member who moved out', { householdId: HOUSEHOLD_ID, status: 'moved' }],
    ['an unknown resident', null],
  ])('refuses %s as head', async (_label, found) => {
    resident.findUnique.mockResolvedValue(found);
    await expect(
      service.update(actor, HOUSEHOLD_ID, { headId: RESIDENT_ID }),
    ).rejects.toMatchObject({
      errors: { headId: expect.any(String) },
    });
    expect(tx.$queryRaw).toHaveBeenCalled(); // khoá dòng nhân khẩu trước khi kiểm tra
    expect(repo.update).not.toHaveBeenCalled();
  });

  it('sets an active member as head and records history', async () => {
    resident.findUnique.mockResolvedValue({
      householdId: HOUSEHOLD_ID,
      status: 'active',
    });
    repo.update.mockResolvedValue({
      ...row,
      headId: RESIDENT_ID,
      head: { name: 'Nguyễn Minh An' },
    });
    await expect(
      service.update(actor, HOUSEHOLD_ID, { headId: RESIDENT_ID }),
    ).resolves.toMatchObject({ headName: 'Nguyễn Minh An' });
    expect(history.record).toHaveBeenCalledWith(
      tx,
      expect.objectContaining({
        kind: 'households',
        before: expect.any(Object),
        after: expect.any(Object),
      }),
    );
  });

  it('maps duplicate code to 409 and a household with residents to 409 HOUSEHOLD_HAS_RESIDENTS', async () => {
    repo.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('dup', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );
    await expect(
      service.create(actor, { code: 'HK-001', apartmentId: row.apartmentId }),
    ).rejects.toMatchObject({
      code: ErrorCode.HOUSEHOLD_CODE_TAKEN,
    });
    repo.delete.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('fk', {
        code: 'P2003',
        clientVersion: 'test',
      }),
    );
    await expect(service.remove(actor, HOUSEHOLD_ID)).rejects.toMatchObject({
      code: ErrorCode.HOUSEHOLD_HAS_RESIDENTS,
      status: 409,
    });
  });
});
