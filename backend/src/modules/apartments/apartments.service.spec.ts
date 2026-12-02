import { Prisma } from '../../generated/prisma/client.js';
import { ErrorCode } from '../../common/errors/error-codes.js';
import { actor, fakeHistory, fakeTx } from '../../testing/fakes.js';
import {
  createApartmentSchema,
  updateApartmentSchema,
} from './apartments.schemas.js';
import { ApartmentsService } from './apartments.service.js';

const prismaError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError(code, {
    code,
    clientVersion: 'test',
  });

const row = {
  id: '00000000-0000-4000-8000-000000000001',
  code: 'A-101',
  floor: 1,
  area: new Prisma.Decimal('72.50'),
  ownerName: null,
  ownerPhone: null,
  status: 'vacant' as const,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

describe('ApartmentsService', () => {
  const tx = fakeTx();
  const repo = {
    transaction: vi.fn((fn: (t: unknown) => unknown) => fn(tx)),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    findById: vi.fn(),
    list: vi.fn(),
  };
  const history = fakeHistory();
  const service = new ApartmentsService(repo as never, history as never);

  beforeEach(() => {
    vi.clearAllMocks();
    repo.transaction.mockImplementation((fn: (t: unknown) => unknown) =>
      fn(tx),
    );
  });

  it('maps a row to the response: Decimal area → number, dates → ISO', async () => {
    repo.findById.mockResolvedValue(row);
    await expect(service.findOne(row.id)).resolves.toMatchObject({
      area: 72.5,
      createdAt: '2026-01-01T00:00:00.000Z',
    });
  });

  it('records history in the same transaction as the write', async () => {
    repo.create.mockResolvedValue(row);
    const input = createApartmentSchema.parse({
      code: 'a-101',
      floor: 1,
      area: 72.5,
    });
    await service.create(actor, input);
    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'A-101' }),
      tx,
    );
    expect(history.record).toHaveBeenCalledWith(
      tx,
      expect.objectContaining({
        kind: 'apartments',
        recordId: row.id,
        actorId: actor.id,
      }),
    );
  });

  it('maps a duplicate code to 409 APARTMENT_CODE_TAKEN', async () => {
    repo.create.mockRejectedValue(prismaError('P2002'));
    const input = createApartmentSchema.parse({
      code: 'a-101',
      floor: 1,
      area: 72.5,
    });
    await expect(service.create(actor, input)).rejects.toMatchObject({
      code: ErrorCode.APARTMENT_CODE_TAKEN,
      status: 409,
    });
  });

  it('answers 404 for a missing apartment on update and delete', async () => {
    repo.findById.mockResolvedValue(null);
    await expect(
      service.update(actor, row.id, { floor: 2 }),
    ).rejects.toMatchObject({ code: ErrorCode.APARTMENT_NOT_FOUND });
    await expect(service.remove(actor, row.id)).rejects.toMatchObject({
      code: ErrorCode.APARTMENT_NOT_FOUND,
    });
  });

  it('refuses to delete an apartment that still has households (FK) with 409 APARTMENT_IN_USE', async () => {
    repo.findById.mockResolvedValue(row);
    repo.delete.mockRejectedValue(prismaError('P2003'));
    await expect(service.remove(actor, row.id)).rejects.toMatchObject({
      code: ErrorCode.APARTMENT_IN_USE,
      status: 409,
    });
  });

  it('paginates the list', async () => {
    repo.list.mockResolvedValue({ items: [row], total: 41 });
    const result = await service.list({
      page: 3,
      pageSize: 20,
      sortBy: 'code',
      sortOrder: 'asc',
    });
    expect(result).toMatchObject({
      total: 41,
      page: 3,
      pageSize: 20,
      totalPages: 3,
    });
  });

  it('checks the owner rule on the merged state when updating', async () => {
    repo.findById.mockResolvedValue(row); // vacant, no owner
    await expect(
      service.update(actor, row.id, { status: 'rented' }),
    ).rejects.toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
      errors: { ownerName: expect.any(String) },
    });
    expect(repo.update).not.toHaveBeenCalled();

    repo.update.mockResolvedValue({
      ...row,
      status: 'rented',
      ownerName: 'Ngô B',
    });
    await expect(
      service.update(actor, row.id, { status: 'rented', ownerName: 'Ngô B' }),
    ).resolves.toMatchObject({ status: 'rented' });
  });
});

describe('apartment schemas', () => {
  it('normalizes the code and turns empty owner fields into null', () => {
    expect(
      createApartmentSchema.parse({
        code: ' b-0101 ',
        floor: 1,
        area: 55.25,
        ownerName: '',
        ownerPhone: '',
      }),
    ).toEqual({
      code: 'B-0101',
      floor: 1,
      area: 55.25,
      ownerName: null,
      ownerPhone: null,
      status: 'vacant',
    });
  });

  it('rejects more than 2 decimals, a fractional floor, an empty update and an occupied apartment without owner', () => {
    expect(
      createApartmentSchema.safeParse({ code: 'A', floor: 1, area: 1.234 })
        .success,
    ).toBe(false);
    expect(
      createApartmentSchema.safeParse({ code: 'A', floor: 1.5, area: 1 })
        .success,
    ).toBe(false);
    expect(updateApartmentSchema.safeParse({}).success).toBe(false);
    const occupied = createApartmentSchema.safeParse({
      code: 'A',
      floor: 1,
      area: 50,
      status: 'occupied',
    });
    expect(occupied.error?.issues[0]?.path).toEqual(['ownerName']);
  });
});
