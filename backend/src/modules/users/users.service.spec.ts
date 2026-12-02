import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { Prisma } from '../../generated/prisma/client.js';
import { ErrorCode } from '../../common/errors/error-codes.js';
import { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';
import type { AuthUser } from './users.types.js';

const user = (overrides: Partial<AuthUser> = {}): AuthUser => ({
  id: 'u1',
  name: 'Admin',
  email: 'admin@bluemoon.vn',
  phone: null,
  role: 'admin',
  status: 'active',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  ...overrides,
});

describe('UsersService', () => {
  let repo: { [K in keyof UsersRepository]: ReturnType<typeof vi.fn> };
  let tokens: { revokeAll: ReturnType<typeof vi.fn> };
  let service: UsersService;
  let activeAdmins: string[];

  beforeEach(() => {
    activeAdmins = ['u1'];
    repo = {
      findById: vi.fn(),
      update: vi.fn(async (id: string, data: Partial<AuthUser>) =>
        user({ id, ...data }),
      ),
      delete: vi.fn(),
      create: vi.fn(),
      withActiveAdminsLocked: vi.fn(
        (fn: (tx: unknown, ids: string[]) => unknown) => fn({}, activeAdmins),
      ),
    } as never;
    tokens = { revokeAll: vi.fn() };
    service = new UsersService(
      repo as never,
      new PasswordHasher({ logN: 10 }),
      tokens as unknown as TokenService,
    );
  });

  it('refuses to demote the last active admin', async () => {
    repo.findById.mockResolvedValue(user());
    await expect(service.updateRole('u1', 'manager')).rejects.toMatchObject({
      code: ErrorCode.LAST_ADMIN,
    });
    expect(repo.update).not.toHaveBeenCalled();
  });

  it('demotes an admin when another active admin remains', async () => {
    activeAdmins = ['u1', 'u2'];
    repo.findById.mockResolvedValue(user());
    await expect(service.updateRole('u1', 'manager')).resolves.toMatchObject({
      role: 'manager',
    });
  });

  it('locks a user and revokes their refresh tokens', async () => {
    repo.findById.mockResolvedValue(user({ id: 'u2', role: 'accountant' }));
    await expect(
      service.updateStatus(user(), 'u2', 'locked'),
    ).resolves.toMatchObject({ status: 'locked' });
    expect(tokens.revokeAll).toHaveBeenCalledWith('u2');
  });

  it('refuses to lock or delete yourself', async () => {
    await expect(
      service.updateStatus(user(), 'u1', 'locked'),
    ).rejects.toMatchObject({ code: ErrorCode.CANNOT_MODIFY_SELF });
    await expect(service.remove(user(), 'u1')).rejects.toMatchObject({
      code: ErrorCode.CANNOT_MODIFY_SELF,
    });
  });

  it('answers 404 for an unknown user', async () => {
    repo.findById.mockResolvedValue(null);
    await expect(service.updateRole('nope', 'manager')).rejects.toMatchObject({
      code: ErrorCode.USER_NOT_FOUND,
      status: 404,
    });
  });

  it('maps a duplicate email to 409 and never returns the password hash', async () => {
    repo.create.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('dup', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );
    await expect(
      service.create({
        name: 'A',
        email: 'a@b.vn',
        role: 'manager',
        password: 'Secret@123',
        phone: null,
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.EMAIL_ALREADY_EXISTS,
      status: 409,
    });

    repo.create.mockImplementationOnce(
      async (data: Record<string, unknown>) => ({ ...user(), ...data }),
    );
    const created = await service.create({
      name: 'A',
      email: 'a@b.vn',
      role: 'manager',
      password: 'Secret@123',
      phone: null,
    });
    expect(created).not.toHaveProperty('passwordHash');
  });
});
