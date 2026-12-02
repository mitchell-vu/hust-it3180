import type { AuthUser } from '../users/users.types.js';
import { ApartmentPolicy } from './apartments.policy.js';

const as = (role: AuthUser['role']) => ({ role }) as AuthUser;

describe('ApartmentPolicy', () => {
  const policy = new ApartmentPolicy();

  it.each([
    ['admin', true, true],
    ['manager', true, true],
    ['accountant', true, false],
  ] as const)('%s: read=%s manage=%s', (role, read, manage) => {
    expect(policy.read(as(role))).toBe(read);
    expect(policy.manage(as(role))).toBe(manage);
  });

  it('denies guests', () => {
    expect(policy.read(null)).toBe(false);
    expect(policy.manage(null)).toBe(false);
  });
});
