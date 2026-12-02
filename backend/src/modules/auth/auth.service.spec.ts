import { PasswordHasher, RefreshTokenError } from '@nestjs/authentication';
import { ErrorCode } from '../../common/errors/error-codes.js';
import type { AuthUser } from '../users/users.types.js';
import { AuthService } from './auth.service.js';

const hasher = new PasswordHasher({ logN: 10 });
const user: AuthUser = {
  id: 'u1',
  name: 'Kế toán',
  email: 'ketoan@bluemoon.vn',
  phone: null,
  role: 'accountant',
  status: 'active',
  createdAt: new Date('2026-01-01T00:00:00Z'),
};
const pair = { accessToken: 'a', expiresIn: 900, refreshToken: 'r' };

describe('AuthService', () => {
  let passwordHash: string;
  const users = {
    findCredentialsByEmail: vi.fn(),
    findById: vi.fn(),
    updatePasswordHash: vi.fn(),
  };
  const tokens = { issue: vi.fn(), refresh: vi.fn(), revoke: vi.fn() };
  const service = new AuthService(users as never, hasher, tokens as never);

  beforeAll(async () => {
    passwordHash = await hasher.hash('Ketoan@123');
  });
  beforeEach(() => {
    vi.resetAllMocks();
    tokens.issue.mockResolvedValue(pair);
  });

  it('signs in and returns tokens, the user and their permissions', async () => {
    users.findCredentialsByEmail.mockResolvedValue({ user, passwordHash });
    const result = await service.login({
      email: user.email,
      password: 'Ketoan@123',
      remember: false,
    });
    expect(result).toMatchObject({
      tokenType: 'Bearer',
      accessToken: 'a',
      user: { id: 'u1', permissions: ['fees.manage', 'reports.view'] },
    });
    expect(result.user).not.toHaveProperty('passwordHash');
    expect(tokens.issue).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ claims: { remember: false } }),
    );
  });

  it('answers a wrong password and an unknown email the same way', async () => {
    users.findCredentialsByEmail.mockResolvedValueOnce({ user, passwordHash });
    const wrongPassword = service.login({
      email: user.email,
      password: 'nope',
      remember: false,
    });
    await expect(wrongPassword).rejects.toMatchObject({
      code: ErrorCode.INVALID_CREDENTIALS,
      status: 401,
    });

    users.findCredentialsByEmail.mockResolvedValueOnce(null);
    const unknownEmail = service.login({
      email: 'ghost@bluemoon.vn',
      password: 'nope',
      remember: false,
    });
    await expect(unknownEmail).rejects.toMatchObject({
      code: ErrorCode.INVALID_CREDENTIALS,
      status: 401,
    });
  });

  it('reports a locked account only after the password is right', async () => {
    users.findCredentialsByEmail.mockResolvedValue({
      user: { ...user, status: 'locked' },
      passwordHash,
    });
    await expect(
      service.login({ email: user.email, password: 'nope', remember: false }),
    ).rejects.toMatchObject({
      code: ErrorCode.INVALID_CREDENTIALS,
    });
    await expect(
      service.login({
        email: user.email,
        password: 'Ketoan@123',
        remember: false,
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.ACCOUNT_LOCKED,
      status: 403,
    });
    expect(tokens.issue).not.toHaveBeenCalled();
  });

  it('maps a spent, expired or unknown refresh token to INVALID_REFRESH_TOKEN', async () => {
    tokens.refresh.mockRejectedValue(new RefreshTokenError('reused'));
    await expect(service.refresh('r')).rejects.toMatchObject({
      code: ErrorCode.INVALID_REFRESH_TOKEN,
      status: 401,
    });
  });

  it('refuses to refresh for a user locked since sign-in', async () => {
    users.findById.mockResolvedValue({ ...user, status: 'locked' });
    tokens.refresh.mockImplementation(
      async (
        _token: string,
        { claims }: { claims: (c: object, id: string) => Promise<object> },
      ) => {
        await claims({}, 'u1');
        return pair;
      },
    );
    await expect(service.refresh('r')).rejects.toMatchObject({
      code: ErrorCode.INVALID_REFRESH_TOKEN,
    });
  });
});
