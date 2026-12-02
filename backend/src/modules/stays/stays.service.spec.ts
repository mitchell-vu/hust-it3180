import { ErrorCode } from '../../common/errors/error-codes.js';
import { actor, fakeHistory, fakeTx } from '../../testing/fakes.js';
import { createStaySchema } from './stays.schemas.js';
import { StaysService } from './stays.service.js';

const RESIDENT_ID = '00000000-0000-4000-8000-000000000020';
const base = {
  startDate: '2026-12-01',
  endDate: '2026-12-10',
  address: 'Đà Nẵng',
};

describe('stay schema rules', () => {
  const errorsOf = (body: Record<string, unknown>) =>
    Object.fromEntries(
      (createStaySchema.safeParse(body).error?.issues ?? []).map((issue) => [
        issue.path[0],
        issue.message,
      ]),
    );

  it('requires a resident for an absence', () => {
    expect(errorsOf({ ...base, type: 'absence' })).toHaveProperty('residentId');
  });

  it('requires a guest name for a temporary stay of someone outside the system', () => {
    expect(errorsOf({ ...base, type: 'temporary' })).toHaveProperty(
      'guestName',
    );
    expect(
      errorsOf({ ...base, type: 'temporary', guestName: 'Hoàng Văn Tùng' }),
    ).toEqual({});
  });

  it('requires endDate on or after startDate', () => {
    expect(
      errorsOf({
        ...base,
        type: 'temporary',
        guestName: 'A',
        endDate: '2026-11-30',
      }),
    ).toHaveProperty('endDate');
  });
});

describe('StaysService', () => {
  const tx = fakeTx();
  const repo = {
    transaction: vi.fn(),
    findById: vi.fn(),
    residentExists: vi.fn(),
    hasOverlap: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  };
  const history = fakeHistory();
  const service = new StaysService(repo as never, history as never);
  const stayRow = (overrides: Record<string, unknown> = {}) => ({
    id: '00000000-0000-4000-8000-000000000030',
    type: 'absence',
    residentId: RESIDENT_ID,
    guestName: null,
    guestIdentity: null,
    startDate: new Date('2026-12-01T00:00:00Z'),
    endDate: new Date('2026-12-10T00:00:00Z'),
    address: 'Đà Nẵng',
    reason: null,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
    resident: { name: 'Nguyễn Minh An' },
    ...overrides,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    repo.transaction.mockImplementation((fn: (t: unknown) => unknown) =>
      fn(tx),
    );
    repo.residentExists.mockResolvedValue(true);
    repo.hasOverlap.mockResolvedValue(false);
  });

  it('refuses overlapping stays of the same resident with 409 STAY_OVERLAP', async () => {
    repo.hasOverlap.mockResolvedValue(true);
    const input = createStaySchema.parse({
      ...base,
      type: 'absence',
      residentId: RESIDENT_ID,
    });
    await expect(service.create(actor, input)).rejects.toMatchObject({
      code: ErrorCode.STAY_OVERLAP,
      status: 409,
    });
    expect(tx.$queryRaw).toHaveBeenCalled(); // khoá dòng nhân khẩu trước khi kiểm tra
  });

  it('drops guest fields when the stay belongs to a resident', async () => {
    repo.create.mockResolvedValue(stayRow());
    const input = createStaySchema.parse({
      ...base,
      type: 'absence',
      residentId: RESIDENT_ID,
      guestName: 'X',
    });
    await service.create(actor, input);
    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({ guestName: null, guestIdentity: null }),
      tx,
    );
  });

  it('validates the merged stay on update and excludes itself from the overlap check', async () => {
    repo.findById.mockResolvedValue(stayRow());
    await expect(
      service.update(actor, stayRow().id, { residentId: null }),
    ).rejects.toMatchObject({
      errors: { residentId: expect.any(String) },
    });

    repo.update.mockResolvedValue(stayRow({ address: 'Huế' }));
    await expect(
      service.update(actor, stayRow().id, { address: 'Huế' }),
    ).resolves.toMatchObject({
      address: 'Huế',
      startDate: '2026-12-01',
    });
    expect(repo.hasOverlap).toHaveBeenCalledWith(
      RESIDENT_ID,
      expect.any(Date),
      expect.any(Date),
      stayRow().id,
      tx,
    );
  });
});
