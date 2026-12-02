import { z } from 'zod';
import { StayType } from '../../generated/prisma/enums.js';
import type { FieldErrors } from '../../common/errors/app.exception.js';
import {
  paginatedSchema,
  paginationQuerySchema,
} from '../../common/pagination/pagination.js';
import {
  dateOnlySchema,
  optionalText,
} from '../../common/validation/validation.js';
import { identitySchema } from '../residents/residents.schemas.js';

const stayFields = {
  type: z.enum(StayType, { error: 'Chọn loại đăng ký.' }),
  /** Nhân khẩu trong hệ thống. Bỏ trống khi người tạm trú đến từ nơi khác (nhập guestName). */
  residentId: z.union([
    z.literal('').transform(() => null),
    z.null(),
    z.uuid({ error: 'Chọn nhân khẩu.' }),
  ]),
  guestName: optionalText(
    z.string().trim().max(100, 'Họ tên tối đa 100 ký tự.'),
  ),
  guestIdentity: optionalText(identitySchema),
  startDate: dateOnlySchema('Nhập ngày bắt đầu hợp lệ.'),
  endDate: dateOnlySchema('Nhập ngày kết thúc hợp lệ.'),
  address: z
    .string({ error: 'Nhập địa chỉ.' })
    .trim()
    .min(1, 'Nhập địa chỉ.')
    .max(255, 'Địa chỉ tối đa 255 ký tự.'),
  reason: optionalText(z.string().trim().max(255, 'Lý do tối đa 255 ký tự.')),
};

export interface StayRuleInput {
  type: StayType;
  residentId?: string | null;
  guestName?: string | null;
  startDate: Date;
  endDate: Date;
}

/**
 * Quy tắc giữa các trường, dùng cho cả tạo mới (trong schema) và cập nhật (trong service, trên dữ liệu đã gộp):
 * tạm vắng phải là nhân khẩu trong hệ thống; tạm trú của người ngoài phải có họ tên; ngày kết thúc ≥ ngày bắt đầu.
 */
export const stayRuleErrors = ({
  type,
  residentId,
  guestName,
  startDate,
  endDate,
}: StayRuleInput): FieldErrors => {
  const errors: FieldErrors = {};
  if (!residentId) {
    if (type !== StayType.temporary)
      errors.residentId = 'Chọn nhân khẩu tạm vắng.';
    else if (!guestName)
      errors.guestName =
        'Nhập họ tên người tạm trú, hoặc chọn nhân khẩu có sẵn.';
  }
  if (endDate < startDate)
    errors.endDate = 'Ngày kết thúc phải từ ngày bắt đầu trở đi.';
  return errors;
};

/* ---------- Request ---------- */

export const createStaySchema = z
  .object({ ...stayFields, residentId: stayFields.residentId.optional() })
  .superRefine((body, ctx) => {
    for (const [path, message] of Object.entries(stayRuleErrors(body)))
      ctx.addIssue({ code: 'custom', path: [path], message });
  });
export type CreateStay = z.infer<typeof createStaySchema>;

export const updateStaySchema = z
  .object(stayFields)
  .partial()
  .refine(
    (body) => Object.values(body).some((value) => value !== undefined),
    'Không có trường nào để cập nhật.',
  );
export type UpdateStay = z.infer<typeof updateStaySchema>;

export const listStaysQuerySchema = paginationQuerySchema.extend({
  /** Tìm theo tên / CCCD nhân khẩu hoặc khách, địa chỉ (không dấu). */
  search: z.string().trim().max(100).optional(),
  type: z.enum(StayType).optional(),
  residentId: z.uuid().optional(),
  /** Chỉ lấy đăng ký còn hiệu lực vào ngày này (YYYY-MM-DD). */
  activeOn: dateOnlySchema().optional(),
});
export type ListStaysQuery = z.infer<typeof listStaysQuerySchema>;

/* ---------- Response ---------- */

export const stayResponseSchema = z.object({
  id: z.uuid(),
  type: z.enum(StayType),
  residentId: z.uuid().nullable(),
  residentName: z.string().nullable(),
  guestName: z.string().nullable(),
  guestIdentity: z.string().nullable(),
  /** YYYY-MM-DD */
  startDate: z.iso.date(),
  endDate: z.iso.date(),
  address: z.string(),
  reason: z.string().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type StayResponse = z.infer<typeof stayResponseSchema>;

export const stayListResponseSchema = paginatedSchema(stayResponseSchema);
