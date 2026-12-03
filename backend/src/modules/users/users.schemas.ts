import { z } from 'zod';
import { UserRole, UserStatus } from '../../generated/prisma/enums.js';
import { paginationQuerySchema } from '../../common/pagination/pagination.js';
import {
  emailSchema,
  optionalText,
  passwordSchema,
  phoneSchema,
} from '../../common/validation/validation.js';

export const nameSchema = z
  .string({ error: 'Vui lòng nhập họ tên.' })
  .trim()
  .min(1, 'Vui lòng nhập họ tên.')
  .max(100, 'Họ tên tối đa 100 ký tự.');

const roleSchema = z.enum(UserRole, { error: 'Vai trò không hợp lệ.' });
const statusSchema = z.enum(UserStatus, { error: 'Trạng thái không hợp lệ.' });

export const USER_SORT_FIELDS = ['createdAt', 'name'] as const;
export type UserSortField = (typeof USER_SORT_FIELDS)[number];

export const listUsersQuerySchema = paginationQuerySchema.extend({
  search: z.string().trim().max(100).optional(),
  role: roleSchema.optional(),
  status: statusSchema.optional(),
  /** `name` sắp theo tên riêng (từ cuối) rồi tới họ, như cách gọi tên người Việt. */
  sortBy: z.enum(USER_SORT_FIELDS).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;

export const createUserSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: optionalText(phoneSchema),
  role: roleSchema,
  /** Mật khẩu tạm, thành viên tự đổi sau khi đăng nhập. */
  password: passwordSchema,
});
export type CreateUser = z.infer<typeof createUserSchema>;

export const updateUserRoleSchema = z.object({ role: roleSchema });
export type UpdateUserRole = z.infer<typeof updateUserRoleSchema>;

export const updateUserSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: optionalText(phoneSchema),
  role: roleSchema,
});
export type UpdateUser = z.infer<typeof updateUserSchema>;

export const resetUserPasswordSchema = z.object({
  /** Mật khẩu tạm mới, thành viên tự đổi sau khi đăng nhập lại. */
  password: passwordSchema,
});
export type ResetUserPassword = z.infer<typeof resetUserPasswordSchema>;

export const updateUserStatusSchema = z.object({ status: statusSchema });
export type UpdateUserStatus = z.infer<typeof updateUserStatusSchema>;
