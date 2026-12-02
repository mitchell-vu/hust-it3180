import { Prisma } from '../../generated/prisma/client.js';
import { ErrorCode } from '../../common/errors/error-codes.js';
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

const actorId = '00000000-0000-4000-8000-000000000002';

describe('ApartmentsService', () => {
  const repo = {
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    findById: vi.fn(),
    list: vi.fn(),
  };
  const service = new ApartmentsService(repo as never);

  beforeEach(() => vi.resetAllMocks());

  it('maps a row to the response: Decimal area → number, dates → ISO', async () => {
    repo.findById.mockResolvedValue(row);
    await expect(service.findOne(row.id)).resolves.toMatchObject({
      area: 72.5,
      createdAt: '2026-01-01T00:00:00.000Z',
    });
  });

  it('maps a duplicate code to 409 APARTMENT_CODE_TAKEN', async () => {
    repo.create.mockRejectedValue(prismaError('P2002'));
    const input = createApartmentSchema.parse({
      code: 'a-101',
      floor: 1,
      area: 72.5,
    });
    await expect(service.create(input, actorId)).rejects.toMatchObject({
      code: ErrorCode.APARTMENT_CODE_TAKEN,
      status: 409,
    });
  });

  it('maps a missing apartment to 404 on update and delete', async () => {
    repo.update.mockRejectedValue(prismaError('P2025'));
    repo.delete.mockRejectedValue(prismaError('P2025'));
    await expect(
      service.update(row.id, { floor: 2 }, actorId),
    ).rejects.toMatchObject({
      code: ErrorCode.APARTMENT_NOT_FOUND,
    });
    await expect(service.remove(row.id, actorId)).rejects.toMatchObject({
      code: ErrorCode.APARTMENT_NOT_FOUND,
    });
  });

  it('refuses to delete an apartment that still has households with 409 APARTMENT_IN_USE', async () => {
    repo.delete.mockRejectedValue(prismaError('P2003'));
    await expect(service.remove(row.id, actorId)).rejects.toMatchObject({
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

  it('rejects more than 2 decimals, a fractional floor and an empty update', () => {
    expect(
      createApartmentSchema.safeParse({ code: 'A', floor: 1, area: 1.234 })
        .success,
    ).toBe(false);
    expect(
      createApartmentSchema.safeParse({ code: 'A', floor: 1.5, area: 1 })
        .success,
    ).toBe(false);
    expect(updateApartmentSchema.safeParse({}).success).toBe(false);
  });
});

describe('owner rule', () => {
  const repo = { update: vi.fn(), findById: vi.fn() };
  const service = new ApartmentsService(repo as never);

  it('requires an owner when creating an occupied or rented apartment', () => {
    const result = createApartmentSchema.safeParse({
      code: 'A',
      floor: 1,
      area: 50,
      status: 'occupied',
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(['ownerName']);
  });

  it('checks the merged state on update', async () => {
    repo.update.mockImplementation(async (_id, input, _actorId, validate) => {
      validate(row);
      return { ...row, ...input };
    });
    await expect(
      service.update(row.id, { status: 'rented' }, actorId),
    ).rejects.toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
      errors: { ownerName: expect.any(String) },
    });
    await expect(
      service.update(row.id, { status: 'rented', ownerName: 'Ngô B' }, actorId),
    ).resolves.toMatchObject({ status: 'rented' });
  });
});
