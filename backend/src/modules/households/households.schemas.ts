import { z } from 'zod';
import {
  paginatedSchema,
  paginationQuerySchema,
} from '../../common/pagination/pagination.js';

/** Mã hộ khẩu: chữ/số và - _ . , lưu dạng IN HOA (vd: HK-001). */
const codeSchema = z
  .string({ error: 'Vui lòng nhập mã hộ khẩu.' })
  .trim()
  .min(1, 'Vui lòng nhập mã hộ khẩu.')
  .max(20, 'Mã hộ khẩu tối đa 20 ký tự.')
  .toUpperCase()
  .regex(
    /^[A-Z0-9][A-Z0-9._-]*$/,
    'Mã hộ khẩu chỉ gồm chữ, số và các ký tự - _ .',
  );

const apartmentIdSchema = z.uuid({ error: 'Chọn căn hộ.' });

/** Chủ hộ tuỳ chọn: chuỗi rỗng / null = chưa có chủ hộ. */
const headIdSchema = z.union([
  z.literal('').transform(() => null),
  z.null(),
  z.uuid({ error: 'Chủ hộ không hợp lệ.' }),
]);

/* ---------- Request ---------- */

/** Hộ mới chưa có thành viên nên chưa chọn được chủ hộ: thêm thành viên rồi sửa hộ để chọn. */
export const createHouseholdSchema = z.object({
  code: codeSchema,
  apartmentId: apartmentIdSchema,
});
export type CreateHousehold = z.infer<typeof createHouseholdSchema>;

export const updateHouseholdSchema = z
  .object({
    code: codeSchema,
    apartmentId: apartmentIdSchema,
    headId: headIdSchema,
  })
  .partial()
  .refine(
    (body) => Object.values(body).some((value) => value !== undefined),
    'Không có trường nào để cập nhật.',
  );
export type UpdateHousehold = z.infer<typeof updateHouseholdSchema>;

export const listHouseholdsQuerySchema = paginationQuerySchema.extend({
  /** Tìm theo mã hộ khẩu (không phân biệt hoa thường). */
  search: z.string().trim().max(100).optional(),
  apartmentId: z.uuid().optional(),
});
export type ListHouseholdsQuery = z.infer<typeof listHouseholdsQuerySchema>;

/* ---------- Response ---------- */

export const householdResponseSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  apartmentId: z.uuid(),
  apartmentCode: z.string(),
  headId: z.uuid().nullable(),
  headName: z.string().nullable(),
  /** Số nhân khẩu đang cư trú (không tính người đã chuyển đi / đã mất). */
  memberCount: z.number().int(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type HouseholdResponse = z.infer<typeof householdResponseSchema>;

export const householdListResponseSchema = paginatedSchema(
  householdResponseSchema,
);
