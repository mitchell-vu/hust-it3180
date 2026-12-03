import { z } from 'zod';
import { FeeType } from '../../generated/prisma/enums.js';
import {
  chargeResponseSchema,
  feeBaseSchema,
  ledgerSummarySchema,
  paymentResponseSchema,
} from '../fees/fees.schemas.js';

const periodSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Kỳ thu không hợp lệ.');

export const reportFilterSchema = z.object({
  period: periodSchema.optional(),
  type: z.enum(FeeType, { error: 'Loại khoản thu không hợp lệ.' }).optional(),
});
export type ReportFilter = z.infer<typeof reportFilterSchema>;

/** Bảng kê một căn: thêm khoảng kỳ `fromPeriod`..`toPeriod` (gồm hai đầu) để xem lịch sử theo tháng / năm. */
export const statementFilterSchema = reportFilterSchema
  .extend({
    fromPeriod: periodSchema.optional(),
    toPeriod: periodSchema.optional(),
  })
  .refine(
    ({ fromPeriod, toPeriod }) =>
      !fromPeriod || !toPeriod || fromPeriod <= toPeriod,
    {
      message: 'Kỳ bắt đầu phải trước hoặc trùng kỳ kết thúc.',
      path: ['toPeriod'],
    },
  );
export type StatementFilter = z.infer<typeof statementFilterSchema>;

export const reportTotalsSchema = z.object({
  /** Chỉ tính phí bắt buộc (đóng góp không có số phải thu). */
  due: z.number().int(),
  paid: z.number().int(),
  remaining: z.number().int(),
  /** Số căn quá hạn, cộng qua các đợt. */
  overdue: z.number().int(),
  /** Tổng tiền đóng góp tự nguyện đã thu. */
  contributed: z.number().int(),
});

export const feeReportSchema = z.object({
  /** Mọi kỳ đã có đợt thu (không theo bộ lọc), mới nhất trước: để dựng ô chọn kỳ. */
  periods: z.array(z.string()),
  totals: reportTotalsSchema,
  items: z.array(ledgerSummarySchema.extend({ fee: feeBaseSchema })),
});
export type FeeReport = z.infer<typeof feeReportSchema>;

export const debtReportSchema = z.object({
  items: z.array(chargeResponseSchema.extend({ fee: feeBaseSchema })),
});
export type DebtReport = z.infer<typeof debtReportSchema>;

export const reportApartmentsSchema = z.object({
  items: z.array(
    z.object({
      apartmentId: z.uuid(),
      apartmentCode: z.string(),
      householdCode: z.string().nullable(),
      ownerName: z.string().nullable(),
    }),
  ),
});
export type ReportApartments = z.infer<typeof reportApartmentsSchema>;

export const statementSchema = z.object({
  totals: z.object({
    due: z.number().int(),
    paid: z.number().int(),
    remaining: z.number().int(),
  }),
  items: z.array(
    chargeResponseSchema.extend({
      fee: feeBaseSchema,
      payments: z.array(paymentResponseSchema),
    }),
  ),
});
export type Statement = z.infer<typeof statementSchema>;

/* ---------- Đối soát theo ngày thu thực tế (UC-20) ---------- */

const MAX_RANGE_DAYS = 366;

export const paymentReportFilterSchema = z
  .object({
    /** Ngày thu (giờ Việt Nam), gồm cả hai đầu. */
    from: z.iso.date({ error: 'Chọn ngày bắt đầu.' }),
    to: z.iso.date({ error: 'Chọn ngày kết thúc.' }),
    type: z.enum(FeeType, { error: 'Loại khoản thu không hợp lệ.' }).optional(),
  })
  .refine(({ from, to }) => from <= to, {
    message: 'Ngày kết thúc phải sau hoặc trùng ngày bắt đầu.',
    path: ['to'],
  })
  .refine(
    ({ from, to }) =>
      (Date.parse(to) - Date.parse(from)) / 86_400_000 < MAX_RANGE_DAYS,
    { message: 'Chỉ đối soát tối đa một năm mỗi lần.', path: ['to'] },
  );
export type PaymentReportFilter = z.infer<typeof paymentReportFilterSchema>;

const amountCountSchema = z.object({
  amount: z.number().int(),
  count: z.number().int(),
});

export const paymentReportSchema = z.object({
  /** Chỉ tính giao dịch còn hiệu lực; `voided` đếm giao dịch đã huỷ trong khoảng. */
  totals: amountCountSchema.extend({ voided: z.number().int() }),
  byDay: z.array(amountCountSchema.extend({ date: z.iso.date() })),
  byType: z.array(amountCountSchema.extend({ type: z.enum(FeeType) })),
  byCollector: z.array(
    amountCountSchema.extend({
      /** Null: giao dịch tự ghi từ thanh toán trực tuyến. */
      collectedByName: z.string().nullable(),
    }),
  ),
  items: z.array(
    paymentResponseSchema.extend({
      fee: feeBaseSchema,
      apartmentCode: z.string(),
      householdCode: z.string().nullable(),
      collectedByName: z.string().nullable(),
    }),
  ),
});
export type PaymentReport = z.infer<typeof paymentReportSchema>;
