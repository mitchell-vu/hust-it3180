import { z } from 'zod';
import {
  FeeNoticeKind,
  FeeNoticeStatus,
  FeeType,
} from '../../generated/prisma/enums.js';

/** Tài khoản nhận tiền dùng cho mã VietQR (UC-25). Một bản ghi duy nhất cho cả chung cư. */
export const paymentSettingsSchema = z.object({
  bankBin: z
    .string({ error: 'Nhập mã BIN ngân hàng.' })
    .trim()
    .regex(/^\d{6}$/, 'Mã BIN gồm 6 chữ số (ví dụ 970436).'),
  bankName: z
    .string({ error: 'Nhập tên ngân hàng.' })
    .trim()
    .min(1, 'Nhập tên ngân hàng.')
    .max(100, 'Tên ngân hàng tối đa 100 ký tự.'),
  accountNo: z
    .string({ error: 'Nhập số tài khoản.' })
    .trim()
    .regex(/^[0-9A-Za-z]{4,19}$/, 'Số tài khoản gồm 4–19 chữ số hoặc chữ cái.'),
  accountName: z
    .string({ error: 'Nhập tên chủ tài khoản.' })
    .trim()
    .min(1, 'Nhập tên chủ tài khoản.')
    .max(100, 'Tên chủ tài khoản tối đa 100 ký tự.')
    .transform((value) => value.toUpperCase()),
});
export type PaymentSettingsInput = z.infer<typeof paymentSettingsSchema>;

export const paymentSettingsResponseSchema = z
  .object({
    bankBin: z.string(),
    bankName: z.string(),
    accountNo: z.string(),
    accountName: z.string(),
    updatedAt: z.iso.datetime(),
  })
  .nullable();
export type PaymentSettingsResponse = z.infer<
  typeof paymentSettingsResponseSchema
>;

export const noticeQuerySchema = z.object({
  /** Chỉ phiếu của một căn; bỏ trống = cả đợt. */
  apartmentId: z.uuid({ error: 'ID không hợp lệ.' }).optional(),
  /** Mặc định chỉ các căn còn phải nộp. */
  unpaidOnly: z.stringbool().default(true),
});
export type NoticeQuery = z.infer<typeof noticeQuerySchema>;

const historySchema = z.object({
  notices: z.number().int(),
  reminders: z.number().int(),
  lastSentAt: z.iso.datetime().nullable(),
  lastStatus: z.enum(FeeNoticeStatus).nullable(),
});

export const noticeItemSchema = z.object({
  chargeId: z.uuid(),
  apartmentId: z.uuid(),
  apartmentCode: z.string(),
  householdCode: z.string().nullable(),
  ownerName: z.string().nullable(),
  /** Chủ hộ (người nhận thông báo) và email của họ. */
  headName: z.string().nullable(),
  email: z.string().nullable(),
  due: z.number().int(),
  paid: z.number().int(),
  remaining: z.number().int(),
  overdue: z.boolean(),
  /** Nội dung chuyển khoản, chứa mã đối chiếu để tự ghi nhận thanh toán trực tuyến (UC-26). */
  transferContent: z.string(),
  /** Mã VietQR (chuỗi EMVCo và ảnh SVG); null khi chưa cấu hình tài khoản nhận hoặc đã nộp đủ. */
  qr: z.object({ payload: z.string(), svg: z.string() }).nullable(),
  history: historySchema,
});
export type NoticeItem = z.infer<typeof noticeItemSchema>;

export const feeNoticesResponseSchema = z.object({
  fee: z.object({
    id: z.uuid(),
    name: z.string(),
    type: z.enum(FeeType),
    period: z.string(),
    dueDate: z.iso.date(),
  }),
  bank: paymentSettingsResponseSchema,
  items: z.array(noticeItemSchema),
});
export type FeeNoticesResponse = z.infer<typeof feeNoticesResponseSchema>;

export const sendNoticesSchema = z.object({
  /** notice = thông báo thu phí (UC-17), reminder = nhắc nợ các căn đã quá hạn (UC-24). */
  kind: z.enum(FeeNoticeKind, { error: 'Chọn loại thông báo.' }),
  /** Các căn cần gửi; bỏ trống = mọi căn còn phải nộp (nhắc nợ: mọi căn quá hạn). */
  apartmentIds: z
    .array(z.uuid({ error: 'ID không hợp lệ.' }))
    .min(1, 'Chọn ít nhất một căn.')
    .max(1000)
    .optional(),
});
export type SendNotices = z.infer<typeof sendNoticesSchema>;

export const sendNoticesResponseSchema = z.object({
  sent: z.number().int(),
  skipped: z.number().int(),
  failed: z.number().int(),
  items: z.array(
    z.object({
      apartmentCode: z.string(),
      status: z.enum(FeeNoticeStatus),
      email: z.string().nullable(),
      error: z.string().nullable(),
    }),
  ),
});
export type SendNoticesResponse = z.infer<typeof sendNoticesResponseSchema>;
