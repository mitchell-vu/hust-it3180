import { z } from 'zod';
import {
  optionalText,
  passwordSchema,
  phoneSchema,
} from '../../common/validation/validation.js';
import { nameSchema } from '../users/users.schemas.js';

export const updateProfileSchema = z.object({
  name: nameSchema,
  phone: optionalText(phoneSchema),
});
export type UpdateProfile = z.infer<typeof updateProfileSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z
    .string({ error: 'Vui lòng nhập mật khẩu hiện tại.' })
    .min(1, 'Vui lòng nhập mật khẩu hiện tại.')
    .max(4096),
  newPassword: passwordSchema,
});
export type ChangePassword = z.infer<typeof changePasswordSchema>;
