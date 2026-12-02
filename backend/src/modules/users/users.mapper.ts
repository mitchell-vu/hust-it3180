import { z } from 'zod';
import { UserRole, UserStatus } from '../../generated/prisma/enums.js';
import type { AuthUser } from './users.types.js';

export const userResponseSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.email(),
  phone: z.string().nullable(),
  role: z.enum(UserRole),
  status: z.enum(UserStatus),
  createdAt: z.iso.datetime(),
});

export type UserResponse = z.infer<typeof userResponseSchema>;

export const toUserResponse = (user: AuthUser): UserResponse => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  status: user.status,
  createdAt: user.createdAt.toISOString(),
});
