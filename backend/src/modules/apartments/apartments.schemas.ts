import { z } from 'zod';
import { ApartmentStatus } from '../../generated/prisma/enums.js';
import {
  paginatedSchema,
  paginationQuerySchema,
} from '../../common/pagination/pagination.js';
import {
  optionalText,
  phoneSchema,
} from '../../common/validation/validation.js';

const statusSchema = z.enum(ApartmentStatus, {
  error: 'Tình trạng không hợp lệ.',
});

/** Mã căn hộ: chữ/số và - _ . , lưu dạng IN HOA (vd: A-1203). */
const codeSchema = z
  .string({ error: 'Vui lòng nhập mã căn hộ.' })
  .trim()
  .min(1, 'Vui lòng nhập mã căn hộ.')
  .max(20, 'Mã căn hộ tối đa 20 ký tự.')
  .toUpperCase()
  .regex(
    /^[A-Z0-9][A-Z0-9._-]*$/,
    'Mã căn hộ chỉ gồm chữ, số và các ký tự - _ .',
  );

const floorSchema = z
  .number({ error: 'Tầng phải là số nguyên.' })
  .int('Tầng phải là số nguyên.')
  .min(-5, 'Tầng không hợp lệ.')
  .max(200, 'Tầng không hợp lệ.');

/** m², tối đa 2 chữ số thập phân (khớp cột DECIMAL(8,2)). */
const areaSchema = z
  .number({ error: 'Diện tích phải là số.' })
  .positive('Diện tích phải lớn hơn 0.')
  .max(999_999.99, 'Diện tích quá lớn.')
  .refine(
    (value) => /^\d+(\.\d{1,2})?$/.test(String(value)),
    'Diện tích tối đa 2 chữ số thập phân.',
  );

const ownerNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(100, 'Tên chủ sở hữu tối đa 100 ký tự.');

/* ---------- Request ---------- */

export const OWNER_REQUIRED_MESSAGE =
  'Nhập chủ sở hữu của căn hộ đang sử dụng.';

/** Căn đang ở / cho thuê phải có chủ sở hữu (căn để trống thì không bắt buộc). */
export const needsOwner = ({
  status,
  ownerName,
}: {
  status: ApartmentStatus;
  ownerName?: string | null;
}) => status !== ApartmentStatus.vacant && !ownerName;

export const createApartmentSchema = z
  .object({
    code: codeSchema,
    floor: floorSchema,
    area: areaSchema,
    ownerName: optionalText(ownerNameSchema),
    ownerPhone: optionalText(phoneSchema),
    status: statusSchema.default(ApartmentStatus.vacant),
  })
  .refine((body) => !needsOwner(body), {
    path: ['ownerName'],
    message: OWNER_REQUIRED_MESSAGE,
  });
export type CreateApartment = z.infer<typeof createApartmentSchema>;

export const updateApartmentSchema = z
  .object({
    code: codeSchema,
    floor: floorSchema,
    area: areaSchema,
    ownerName: optionalText(ownerNameSchema),
    ownerPhone: optionalText(phoneSchema),
    status: statusSchema,
  })
  .partial()
  .refine(
    (body) => Object.values(body).some((value) => value !== undefined),
    'Không có trường nào để cập nhật.',
  );
export type UpdateApartment = z.infer<typeof updateApartmentSchema>;

export const APARTMENT_SORT_FIELDS = [
  'code',
  'floor',
  'area',
  'createdAt',
] as const;

export const listApartmentsQuerySchema = paginationQuerySchema.extend({
  /** Tìm theo mã căn, tên hoặc SĐT chủ sở hữu (không phân biệt hoa thường). */
  search: z.string().trim().max(100).optional(),
  status: statusSchema.optional(),
  floor: z.coerce.number().int().optional(),
  sortBy: z.enum(APARTMENT_SORT_FIELDS).default('code'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
});
export type ListApartmentsQuery = z.infer<typeof listApartmentsQuerySchema>;

/* ---------- Response ---------- */

export const apartmentResponseSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  floor: z.number().int(),
  area: z.number(),
  ownerName: z.string().nullable(),
  ownerPhone: z.string().nullable(),
  status: z.enum(ApartmentStatus),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type ApartmentResponse = z.infer<typeof apartmentResponseSchema>;

export const apartmentListResponseSchema = paginatedSchema(
  apartmentResponseSchema,
);
