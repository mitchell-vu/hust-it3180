import { z } from 'zod';
import { OnlinePaymentStatus } from '../../generated/prisma/enums.js';
import { optionalText } from '../../common/validation/validation.js';

/** Kết quả giao dịch cổng thanh toán gửi về (UC-26). */
export const webhookSchema = z.object({
  /** Mã giao dịch của cổng; gửi lại cùng mã thì không ghi trùng. */
  externalId: z.string().trim().min(1).max(100),
  amount: z.number().int().positive().max(2_000_000_000),
  /** Nội dung chuyển khoản, chứa mã đối chiếu "BM…" của phiếu thông báo. */
  content: z.string().max(500),
  paidAt: z.iso.datetime({ offset: true }),
});
export type WebhookPayload = z.infer<typeof webhookSchema>;

/** Chuỗi được ký HMAC-SHA256: các trường nối bằng "|" theo thứ tự cố định. */
export const signedString = (payload: WebhookPayload) =>
  [payload.externalId, payload.amount, payload.paidAt, payload.content].join(
    '|',
  );

export const listOnlinePaymentsQuerySchema = z.object({
  status: z.enum(OnlinePaymentStatus).optional(),
});
export type ListOnlinePaymentsQuery = z.infer<
  typeof listOnlinePaymentsQuerySchema
>;

export const assignOnlinePaymentSchema = z.object({
  feeId: z.uuid({ error: 'Chọn đợt thu.' }),
  apartmentId: z.uuid({ error: 'Chọn căn hộ.' }),
});
export type AssignOnlinePayment = z.infer<typeof assignOnlinePaymentSchema>;

export const ignoreOnlinePaymentSchema = z.object({
  note: optionalText(z.string().trim().max(200, 'Ghi chú tối đa 200 ký tự.')),
});
export type IgnoreOnlinePayment = z.infer<typeof ignoreOnlinePaymentSchema>;

export const onlinePaymentResponseSchema = z.object({
  id: z.uuid(),
  externalId: z.string(),
  amount: z.number().int(),
  content: z.string(),
  paidAt: z.iso.datetime(),
  receivedAt: z.iso.datetime(),
  status: z.enum(OnlinePaymentStatus),
  note: z.string().nullable(),
  /** Mã đối chiếu tìm được trong nội dung chuyển khoản. */
  reference: z.string().nullable(),
  /** Giao dịch nộp tiền đã ghi (khi đã khớp). */
  payment: z
    .object({
      id: z.uuid(),
      receiptNo: z.number().int(),
      feeId: z.uuid(),
      feeName: z.string(),
      period: z.string(),
      apartmentCode: z.string(),
    })
    .nullable(),
  handledAt: z.iso.datetime().nullable(),
});
export type OnlinePaymentResponse = z.infer<typeof onlinePaymentResponseSchema>;
export const onlinePaymentListSchema = z.object({
  items: z.array(onlinePaymentResponseSchema),
});
