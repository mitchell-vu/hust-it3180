import type { UserRole } from '../../generated/prisma/enums.js';

/**
 * Phân quyền theo vai trò (RBAC), giống hệt `frontend/src/features/auth/models/permission.model.ts`.
 * Mỗi tài khoản có đúng một vai trò; route và policy kiểm tra theo **quyền**, không theo vai trò.
 */
export const PERMISSIONS = [
  'accounts.manage',
  'residents.manage',
  'fees.manage',
  'reports.view',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  admin: ['accounts.manage', 'residents.manage', 'fees.manage', 'reports.view'],
  manager: ['residents.manage', 'reports.view'],
  accountant: ['fees.manage', 'reports.view'],
};

export const permissionsOf = (role: UserRole): readonly Permission[] =>
  ROLE_PERMISSIONS[role];

/** `user` có thể là null (khách): khi đó luôn false. */
export const hasPermission = (
  user: { role: UserRole } | null | undefined,
  permission: Permission,
): boolean => !!user && ROLE_PERMISSIONS[user.role].includes(permission);

export const hasAnyPermission = (
  user: { role: UserRole } | null | undefined,
  ...permissions: Permission[]
): boolean => permissions.some((permission) => hasPermission(user, permission));
