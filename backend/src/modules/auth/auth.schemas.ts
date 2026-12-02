import { z } from 'zod';
import {
  emailSchema,
  passwordSchema,
} from '../../common/validation/validation.js';
import { PERMISSIONS } from '../authorization/permissions.js';
import { userResponseSchema } from '../users/users.mapper.js';
import { OTP_LENGTH } from './password-reset.service.js';

/* ---------- Request ---------- */

export const loginSchema = z.object({
  email: emailSchema,
  // Không áp quy tắc độ dài ở đây: mật khẩu đặt theo quy tắc cũ vẫn phải đăng nhập được.
  password: z
    .string({ error: 'Vui lòng nhập mật khẩu.' })
    .min(1, 'Vui lòng nhập mật khẩu.')
    .max(4096),
  /** "Ghi nhớ 30 ngày". false: phiên (refresh token) chỉ sống 1 ngày. */
  remember: z.boolean().default(false),
});
export type Login = z.infer<typeof loginSchema>;

export const refreshTokenSchema = z.object({
  refreshToken: z
    .string({ error: 'Thiếu refresh token.' })
    .min(1, 'Thiếu refresh token.')
    .max(512),
});
export type RefreshTokenBody = z.infer<typeof refreshTokenSchema>;

export const forgotPasswordSchema = z.object({ email: emailSchema });
export type ForgotPassword = z.infer<typeof forgotPasswordSchema>;

export const verifyOtpSchema = z.object({
  email: emailSchema,
  otp: z
    .string({ error: `Vui lòng nhập đủ ${OTP_LENGTH} chữ số.` })
    .regex(
      new RegExp(`^\\d{${OTP_LENGTH}}$`),
      `Vui lòng nhập đủ ${OTP_LENGTH} chữ số.`,
    ),
});
export type VerifyOtp = z.infer<typeof verifyOtpSchema>;

export const resetPasswordSchema = z.object({
  resetToken: z
    .string({ error: 'Thiếu reset token.' })
    .min(1, 'Thiếu reset token.')
    .max(256),
  password: passwordSchema,
});
export type ResetPassword = z.infer<typeof resetPasswordSchema>;

/* ---------- Response ---------- */

export const tokenPairSchema = z.object({
  tokenType: z.literal('Bearer'),
  accessToken: z.string(),
  /** Số giây đến khi access token hết hạn. */
  expiresIn: z.number().int(),
  refreshToken: z.string(),
});
export type TokenPairResponse = z.infer<typeof tokenPairSchema>;

export const authUserResponseSchema = userResponseSchema.extend({
  permissions: z.array(z.enum(PERMISSIONS)),
});
export type AuthUserResponse = z.infer<typeof authUserResponseSchema>;

export const loginResponseSchema = tokenPairSchema.extend({
  user: authUserResponseSchema,
});
export type LoginResponse = z.infer<typeof loginResponseSchema>;

export const verifyOtpResponseSchema = z.object({
  resetToken: z.string(),
  expiresIn: z.number().int(),
});
