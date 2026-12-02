import { z } from 'zod';
import { VehicleType } from '../../generated/prisma/enums.js';
import type { FieldErrors } from '../../common/errors/app.exception.js';
import {
  paginatedSchema,
  paginationQuerySchema,
} from '../../common/pagination/pagination.js';
import {
  dateOnlySchema,
  optionalText,
} from '../../common/validation/validation.js';

/** Chuẩn hoá biển số để so trùng: bỏ khoảng trắng, dấu chấm, gạch ngang; viết hoa. */
export const normalizePlate = (plate: string) =>
  plate.toUpperCase().replace(/[\s.-]/g, '');

/** Biển số Việt Nam, ví dụ 29A-123.45, 30H-1234, 29B1-234.56 (sau khi chuẩn hoá). */
const PLATE_PATTERN = /^\d{2}[A-Z]{1,2}\d{0,2}\d{4,5}$/;

const plateSchema = z
  .string({ error: 'Nhập biển số.' })
  .trim()
  .min(1, 'Nhập biển số.')
  .max(15, 'Biển số không hợp lệ (ví dụ 29A-123.45).')
  .toUpperCase()
  .refine(
    (plate) => PLATE_PATTERN.test(normalizePlate(plate)),
    'Biển số không hợp lệ (ví dụ 29A-123.45).',
  );

const vehicleFields = {
  plate: plateSchema,
  type: z.enum(VehicleType, { error: 'Chọn loại phương tiện.' }),
  apartmentId: z.uuid({ error: 'Chọn căn hộ.' }),
  ownerName: optionalText(
    z.string().trim().max(100, 'Tên chủ xe tối đa 100 ký tự.'),
  ),
  startDate: dateOnlySchema('Nhập ngày bắt đầu gửi hợp lệ.'),
  /** Ngày ngừng gửi; bỏ trống / null khi vẫn đang gửi. */
  endDate: z
    .union([
      z.literal('').transform(() => null),
      z.null(),
      dateOnlySchema('Ngày ngừng gửi không hợp lệ.'),
    ])
    .optional(),
};

/** Ngày ngừng gửi không trước ngày bắt đầu (dùng cho tạo mới và cho dữ liệu đã gộp khi sửa). */
export const vehicleRuleErrors = ({
  startDate,
  endDate,
}: {
  startDate: Date;
  endDate?: Date | null;
}): FieldErrors =>
  endDate && endDate < startDate
    ? { endDate: 'Ngày ngừng gửi phải từ ngày bắt đầu trở đi.' }
    : {};

/* ---------- Request ---------- */

export const createVehicleSchema = z
  .object(vehicleFields)
  .superRefine((body, ctx) => {
    for (const [path, message] of Object.entries(vehicleRuleErrors(body)))
      ctx.addIssue({ code: 'custom', path: [path], message });
  });
export type CreateVehicle = z.infer<typeof createVehicleSchema>;

export const updateVehicleSchema = z
  .object(vehicleFields)
  .partial()
  .refine(
    (body) => Object.values(body).some((value) => value !== undefined),
    'Không có trường nào để cập nhật.',
  );
export type UpdateVehicle = z.infer<typeof updateVehicleSchema>;

export const listVehiclesQuerySchema = paginationQuerySchema.extend({
  /** Tìm theo biển số (bỏ qua dấu chấm, gạch) hoặc tên chủ xe, không dấu. */
  search: z.string().trim().max(50).optional(),
  apartmentId: z.uuid().optional(),
  type: z.enum(VehicleType).optional(),
  /** true: đang gửi (chưa có ngày ngừng hoặc ngày ngừng từ hôm nay trở đi). */
  active: z.stringbool().optional(),
});
export type ListVehiclesQuery = z.infer<typeof listVehiclesQuerySchema>;

/* ---------- Response ---------- */

export const vehicleResponseSchema = z.object({
  id: z.uuid(),
  plate: z.string(),
  type: z.enum(VehicleType),
  apartmentId: z.uuid(),
  apartmentCode: z.string(),
  ownerName: z.string().nullable(),
  /** YYYY-MM-DD */
  startDate: z.iso.date(),
  endDate: z.iso.date().nullable(),
  /** Đang gửi tính đến hôm nay. */
  active: z.boolean(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type VehicleResponse = z.infer<typeof vehicleResponseSchema>;

export const vehicleListResponseSchema = paginatedSchema(vehicleResponseSchema);
