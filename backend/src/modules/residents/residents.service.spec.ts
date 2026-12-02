import { ErrorCode } from '../../common/errors/error-codes.js';
import { actorId, fakeTx } from '../../testing/fakes.js';
import { createResidentSchema } from './residents.schemas.js';
import { ResidentsService } from './residents.service.js';

const ID = '00000000-0000-4000-8000-000000000020';
const HOUSEHOLD_ID = '00000000-0000-4000-8000-000000000010';
const row = (overrides: Record<string, unknown> = {}) => ({
  id: ID,
  name: 'Nguyễn Minh An',
  birthDate: new Date('1986-04-12T00:00:00Z'),
  gender: 'male',
  identity: null,
  phone: null,
  email: null,
  householdId: HOUSEHOLD_ID,
  relationship: null,
  status: 'active',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
  household: { code: 'HK-001' },
  headOf: null,
  ...overrides,
});

describe('ResidentsService', () => {
  const tx = fakeTx();
  const repo = {
    transaction: vi.fn(),
    findById: vi.fn(),
    householdExists: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    create: vi.fn(),
  };
  const service = new ResidentsService(repo as never);

  beforeEach(() => {
    vi.clearAllMocks();
    repo.transaction.mockImplementation((fn: (t: unknown) => unknown) =>
      fn(tx),
    );
    repo.householdExists.mockResolvedValue(true);
  });

  it('formats birthDate as YYYY-MM-DD and flags the head', async () => {
    repo.findById.mockResolvedValue(row({ headOf: { id: HOUSEHOLD_ID } }));
    await expect(service.findOne(ID)).resolves.toMatchObject({
      birthDate: '1986-04-12',
      householdCode: 'HK-001',
      isHead: true,
    });
  });

  it('keeps the head in their household and active', async () => {
    repo.findById.mockResolvedValue(row({ headOf: { id: HOUSEHOLD_ID } }));
    await expect(
      service.update(
        ID,
        {
          householdId: '00000000-0000-4000-8000-000000000011',
          status: 'moved',
        },
        actorId,
      ),
    ).rejects.toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
      errors: { householdId: expect.any(String), status: expect.any(String) },
    });
    expect(repo.update).not.toHaveBeenCalled();
  });

  it('lets a non-head member move to another household', async () => {
    repo.findById.mockResolvedValue(row());
    repo.update.mockResolvedValue(
      row({
        householdId: '00000000-0000-4000-8000-000000000011',
        household: { code: 'HK-002' },
      }),
    );
    await expect(
      service.update(
        ID,
        {
          householdId: '00000000-0000-4000-8000-000000000011',
        },
        actorId,
      ),
    ).resolves.toMatchObject({
      householdCode: 'HK-002',
    });
  });

  it('refuses to delete the head', async () => {
    repo.findById.mockResolvedValue(row({ headOf: { id: HOUSEHOLD_ID } }));
    await expect(service.remove(ID, actorId)).rejects.toMatchObject({
      code: ErrorCode.RESIDENT_IS_HEAD,
      status: 409,
    });
    expect(repo.delete).not.toHaveBeenCalled();
  });
});

describe('resident schema', () => {
  const valid = {
    name: 'An',
    birthDate: '1990-01-01',
    gender: 'male',
    householdId: HOUSEHOLD_ID,
  };

  it('accepts optional fields left empty and defaults the status to active', () => {
    expect(
      createResidentSchema.parse({
        ...valid,
        identity: '',
        phone: '',
        email: '',
      }),
    ).toMatchObject({
      identity: null,
      phone: null,
      email: null,
      status: 'active',
      birthDate: new Date('1990-01-01T00:00:00Z'),
    });
  });

  it('rejects a birth date in the future and an identity that is not 9 or 12 digits', () => {
    const result = createResidentSchema.safeParse({
      ...valid,
      birthDate: '2999-01-01',
      identity: '1234',
    });
    expect(result.error?.issues.map((issue) => issue.path[0]).sort()).toEqual([
      'birthDate',
      'identity',
    ]);
  });
});
