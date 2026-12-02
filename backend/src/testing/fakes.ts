import type { AuthUser } from '../modules/users/users.types.js';

/** Người thao tác giả cho unit test. */
export const actor: AuthUser = {
  id: '00000000-0000-4000-8000-0000000000aa',
  name: 'Quản lý',
  email: 'quanly@bluemoon.vn',
  phone: null,
  role: 'manager',
  status: 'active',
  createdAt: new Date('2026-01-01T00:00:00Z'),
};

/** `tx` giả: `$queryRaw` (khoá dòng) không làm gì, các bảng khác do từng test gán thêm. */
export const fakeTx = (extra: Record<string, unknown> = {}) => ({
  $queryRaw: vi.fn(),
  ...extra,
});

/** Lịch sử giả: ghi lại các lần `record()`. */
export const fakeHistory = () => ({ record: vi.fn() });
