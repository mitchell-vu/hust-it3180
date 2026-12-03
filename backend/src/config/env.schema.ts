import { z } from 'zod';

/** Biến môi trường, kiểm tra một lần lúc khởi động: thiếu hay sai là app không chạy. */
export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.url(),
  /** HS256 cần khoá ít nhất 32 byte: `openssl rand -base64 32`. */
  JWT_SECRET: z.string().min(32, 'JWT_SECRET phải dài ít nhất 32 ký tự'),
  ACCESS_TOKEN_TTL: z.string().default('15m'),
  /** Refresh token khi tick "Ghi nhớ 30 ngày". */
  REFRESH_TOKEN_TTL: z.string().default('30d'),
  /** Danh sách origin của frontend, phân tách bằng dấu phẩy. */
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5173')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),
  /** Bật Swagger UI ở /docs. Mặc định bật ngoài production. */
  SWAGGER_ENABLED: z.stringbool().optional(),
  /** Khoá HMAC dùng chung với cổng thanh toán (UC-26). Bỏ trống = tắt endpoint nhận kết quả thanh toán. */
  PAYMENT_WEBHOOK_SECRET: z
    .string()
    .min(16, 'PAYMENT_WEBHOOK_SECRET phải dài ít nhất 16 ký tự')
    .optional(),
});

export type Env = z.infer<typeof envSchema>;

export const validateEnv = (config: Record<string, unknown>): Env => {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    throw new Error(
      `Biến môi trường không hợp lệ:\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
};
