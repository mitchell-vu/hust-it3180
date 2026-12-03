import { z } from 'zod';
import { FeeType, PaymentSource } from '../../generated/prisma/enums.js';
import type { FieldErrors } from '../../common/errors/app.exception.js';
import {
  paginatedSchema,
  paginationQuerySchema,
} from '../../common/pagination/pagination.js';
import {
  dateOnlySchema,
  optionalText,
} from '../../common/validation/validation.js';

const MONEY_MAX = 2_000_000_000;
const PERIOD = /^\d{4}-(0[1-9]|1[0-2])$/;

const typeSchema = z.enum(FeeType, { error: 'Chọn loại khoản thu.' });
const periodSchema = z
  .string({ error: 'Chọn tháng và năm của kỳ thu.' })
  .regex(PERIOD, 'Chọn tháng và năm của kỳ thu.');

const feeFields = {
  name: z
    .string({ error: 'Nhập tên khoản thu.' })
    .trim()
    .min(1, 'Nhập tên khoản thu.')
    .max(120, 'Tên khoản thu tối đa 120 ký tự.'),
  type: typeSchema,
  /** Kỳ thu YYYY-MM. */
  period: periodSchema,
  /** Phí bắt buộc: đơn giá đ/m². Đóng góp: mức gợi ý (đ). Phí gửi xe: bỏ trống (dùng đơn giá gửi xe). */
  rate: z
    .number({ error: 'Nhập số tiền nguyên dương.' })
    .int('Nhập số tiền nguyên dương.')
    .positive('Nhập số tiền nguyên dương.')
    .max(100_000_000, 'Số tiền quá lớn.')
    .optional(),
  /** Hạn nộp YYYY-MM-DD; với đóng góp là ngày kết thúc đợt. */
  dueDate: dateOnlySchema('Chọn hạn nộp.'),
  description: optionalText(
    z.string().trim().max(500, 'Mô tả tối đa 500 ký tự.'),
  ),
};

export interface FeeRuleInput {
  type: FeeType;
  period: string;
  rate?: number;
  dueDate: Date;
}

/** Khoản thu hộ: số tiền từng căn nhập theo thông báo của nhà cung cấp, không tính trong hệ thống. */
export const UTILITY_TYPES: readonly FeeType[] = [
  'electricity',
  'water',
  'internet',
];
export const isUtility = (type: FeeType) => UTILITY_TYPES.includes(type);

/** Loại khoản thu không nhập đơn giá trong đợt (gửi xe: đơn giá cấu hình; thu hộ: số tiền từng căn). */
export const hasNoRate = (type: FeeType) =>
  type === 'parking' || isUtility(type);

/**
 * Quy tắc giữa các trường, dùng cho tạo mới (trong schema) và cập nhật (trong service, trên dữ liệu đã gộp):
 * đơn giá phí dịch vụ 2.500–16.500 đ/m², phí quản lý từ 7.000 đ/m², hạn nộp không trước ngày đầu kỳ.
 */
export const feeRuleErrors = ({
  type,
  period,
  rate,
  dueDate,
}: FeeRuleInput): FieldErrors => {
  const errors: FieldErrors = {};
  if (hasNoRate(type)) {
    // Phí gửi xe tính theo đơn giá gửi xe cấu hình, không nhập đơn giá trong đợt.
  } else if (rate === undefined) errors.rate = 'Nhập số tiền nguyên dương.';
  else if (type === 'service' && (rate < 2500 || rate > 16500))
    errors.rate = 'Nhập đơn giá từ 2.500 đến 16.500 đ/m².';
  else if (type === 'management' && rate < 7000)
    errors.rate = 'Nhập đơn giá từ 7.000 đ/m².';
  if (PERIOD.test(period) && dueDate < new Date(`${period}-01T00:00:00.000Z`)) {
    errors.dueDate = 'Hạn nộp phải từ ngày đầu kỳ thu trở đi.';
  }
  return errors;
};

/* ---------- Request ---------- */

export const createFeeSchema = z.object(feeFields).superRefine((body, ctx) => {
  for (const [path, message] of Object.entries(feeRuleErrors(body)))
    ctx.addIssue({ code: 'custom', path: [path], message });
});
export type CreateFee = z.infer<typeof createFeeSchema>;

export const updateFeeSchema = z
  .object(feeFields)
  .partial()
  .refine(
    (body) => Object.values(body).some((value) => value !== undefined),
    'Không có trường nào để cập nhật.',
  );
export type UpdateFee = z.infer<typeof updateFeeSchema>;

export const listFeesQuerySchema = paginationQuerySchema.extend({
  type: typeSchema.optional(),
  period: periodSchema.optional(),
  /** Tìm theo tên khoản thu. */
  search: z.string().trim().max(100).optional(),
});
export type ListFeesQuery = z.infer<typeof listFeesQuerySchema>;

export const collectPaymentSchema = z.object({
  apartmentId: z.uuid({ error: 'Chọn căn hộ.' }),
  amount: z
    .number({ error: 'Nhập số tiền nguyên dương.' })
    .int('Nhập số tiền nguyên dương.')
    .positive('Nhập số tiền nguyên dương.')
    .max(MONEY_MAX, 'Số tiền vượt giới hạn cho phép.'),
  payerName: z
    .string({ error: 'Nhập tên người nộp.' })
    .trim()
    .min(1, 'Nhập tên người nộp.')
    .max(80, 'Tên người nộp tối đa 80 ký tự.'),
  note: optionalText(z.string().trim().max(200, 'Ghi chú tối đa 200 ký tự.')),
});
export type CollectPayment = z.infer<typeof collectPaymentSchema>;

export const voidPaymentSchema = z.object({
  reason: z
    .string({ error: 'Nhập lý do huỷ giao dịch.' })
    .trim()
    .min(1, 'Nhập lý do huỷ giao dịch.')
    .max(200, 'Lý do tối đa 200 ký tự.'),
});
export type VoidPayment = z.infer<typeof voidPaymentSchema>;

/* ---------- Response ---------- */

export const ledgerSummarySchema = z.object({
  due: z.number().int(),
  paid: z.number().int(),
  remaining: z.number().int(),
  /** Số căn đã nộp đủ (phí bắt buộc) / đã đóng góp. */
  completed: z.number().int(),
  overdue: z.number().int(),
  count: z.number().int(),
});

export const feeBaseSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  type: z.enum(FeeType),
  period: z.string(),
  rate: z.number().int(),
  /** Phí gửi xe: đơn giá (đ/xe/tháng) lúc lập đợt. Loại khác: null. */
  parkingRates: z
    .object({ motorbike: z.number().int(), car: z.number().int() })
    .nullable(),
  dueDate: z.iso.date(),
  description: z.string().nullable(),
  createdAt: z.iso.datetime(),
});
export type FeeBaseResponse = z.infer<typeof feeBaseSchema>;

export const feeSummaryResponseSchema = feeBaseSchema.extend({
  chargeCount: z.number().int(),
  /** Kể cả giao dịch đã huỷ. > 0 thì không sửa được loại / kỳ / đơn giá và không xoá được. */
  paymentCount: z.number().int(),
  summary: ledgerSummarySchema,
});
export type FeeSummaryResponse = z.infer<typeof feeSummaryResponseSchema>;

export const chargeResponseSchema = z.object({
  chargeId: z.uuid(),
  apartmentId: z.uuid(),
  apartmentCode: z.string(),
  householdCode: z.string().nullable(),
  ownerName: z.string().nullable(),
  area: z.number(),
  due: z.number().int(),
  /** Phí gửi xe: số xe tính phí của căn trong kỳ. Loại khác: null. */
  vehicles: z
    .object({ motorbike: z.number().int(), car: z.number().int() })
    .nullable(),
  paid: z.number().int(),
  remaining: z.number().int(),
  completed: z.boolean(),
  overdue: z.boolean(),
});
export type ChargeResponse = z.infer<typeof chargeResponseSchema>;

export const paymentResponseSchema = z.object({
  id: z.uuid(),
  /** Số biên lai, tăng dần theo thứ tự ghi nhận. */
  receiptNo: z.number().int(),
  chargeId: z.uuid(),
  /** manual: kế toán ghi nhận; online: tự ghi từ thanh toán trực tuyến. */
  source: z.enum(PaymentSource),
  apartmentId: z.uuid(),
  amount: z.number().int(),
  payerName: z.string(),
  note: z.string().nullable(),
  paidAt: z.iso.datetime(),
  voidedAt: z.iso.datetime().nullable(),
  voidReason: z.string().nullable(),
});
export type PaymentResponse = z.infer<typeof paymentResponseSchema>;

/** Biên lai của một lần nộp: thông tin căn hộ, khoản thu và người thu tại thời điểm ghi nhận. */
export const receiptResponseSchema = paymentResponseSchema.extend({
  amountInWords: z.string(),
  fee: feeBaseSchema,
  apartmentCode: z.string(),
  householdCode: z.string().nullable(),
  ownerName: z.string().nullable(),
  collectedByName: z.string().nullable(),
  voidedByName: z.string().nullable(),
});
export type ReceiptResponse = z.infer<typeof receiptResponseSchema>;

export const feeDetailResponseSchema = feeSummaryResponseSchema.extend({
  charges: z.array(chargeResponseSchema),
  payments: z.array(paymentResponseSchema),
});
export type FeeDetailResponse = z.infer<typeof feeDetailResponseSchema>;

export const feeListResponseSchema = paginatedSchema(feeSummaryResponseSchema);
export const syncChargesResponseSchema = z.object({ added: z.number().int() });

/* ---------- Đơn giá gửi xe ---------- */

const parkingRateField = z
  .number({ error: 'Nhập số tiền nguyên dương.' })
  .int('Nhập số tiền nguyên dương.')
  .positive('Nhập số tiền nguyên dương.')
  .max(100_000_000, 'Số tiền quá lớn.');

export const parkingRatesSchema = z.object({
  motorbike: parkingRateField,
  car: parkingRateField,
});
export type ParkingRates = z.infer<typeof parkingRatesSchema>;
export const DEFAULT_PARKING_RATES: ParkingRates = {
  motorbike: 70_000,
  car: 1_200_000,
};

/* ---------- Thu hộ: số tiền từng căn ---------- */

export const utilityAmountsSchema = z
  .object({
    /** Danh sách căn có phát sinh; căn không có trong danh sách = không phát sinh. */
    amounts: z.array(
      z.object({
        apartmentId: z.uuid({ error: 'Căn hộ không hợp lệ.' }),
        amount: z
          .number({ error: 'Nhập số tiền nguyên dương.' })
          .int('Nhập số tiền nguyên dương.')
          .positive('Nhập số tiền nguyên dương.')
          .max(MONEY_MAX, 'Số tiền vượt giới hạn cho phép.'),
      }),
    ),
  })
  .refine(
    ({ amounts }) =>
      new Set(amounts.map((item) => item.apartmentId)).size === amounts.length,
    'Mỗi căn hộ chỉ nhập một số tiền.',
  );
export type UtilityAmounts = z.infer<typeof utilityAmountsSchema>;
