import { z } from 'zod';

/** Nội dung tệp CSV (frontend đọc tệp rồi gửi dạng văn bản). `dryRun` = chỉ kiểm tra, không lưu. */
export const importRequestSchema = z.object({
  csv: z
    .string({ error: 'Chọn tệp CSV.' })
    .min(1, 'Tệp rỗng.')
    .max(1_000_000, 'Tệp tối đa 1 MB.'),
  dryRun: z.boolean().default(true),
});
export type ImportRequest = z.infer<typeof importRequestSchema>;

export const importResultSchema = z.object({
  dryRun: z.boolean(),
  /** Số dòng dữ liệu (không tính tiêu đề). */
  total: z.number().int(),
  valid: z.number().int(),
  invalid: z.number().int(),
  /** Số bản ghi đã lưu (căn hộ / nhân khẩu); 0 khi chỉ kiểm tra. */
  created: z.number().int(),
  /** Nhập hộ khẩu: số hộ hợp lệ (khi kiểm tra) hoặc đã lưu. */
  households: z.number().int().nullable(),
  rows: z.array(
    z.object({
      line: z.number().int(),
      /** Mã căn hoặc mã hộ của dòng. */
      key: z.string(),
      /** Mô tả ngắn: chủ sở hữu, họ tên nhân khẩu… */
      label: z.string(),
      errors: z.array(z.string()),
    }),
  ),
});
export type ImportResult = z.infer<typeof importResultSchema>;
export type ImportRow = ImportResult['rows'][number];
