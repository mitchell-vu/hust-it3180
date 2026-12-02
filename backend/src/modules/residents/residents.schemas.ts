import { z } from 'zod';
import { Gender, ResidentStatus } from '../../generated/prisma/enums.js';
import {
  paginatedSchema,
  paginationQuerySchema,
} from '../../common/pagination/pagination.js';
import {
  dateOnlySchema,
  optionalText,
  phoneSchema,
  todayInVietnam,
} from '../../common/validation/validation.js';

export const identitySchema = z
  .string()
  .trim()
  .regex(/^(\d{9}|\d{12})$/, 'Nhập 9 hoặc 12 chữ số.');

const nameSchema = z
  .string({ error: 'Nhập họ và tên.' })
  .trim()
  .min(1, 'Nhập họ và tên.')
  .max(100, 'Họ và tên tối đa 100 ký tự.');

const birthDateSchema = dateOnlySchema('Nhập ngày sinh hợp lệ.').refine(
  (date) => date <= todayInVietnam(),
  'Nhập ngày sinh hợp lệ.',
);

const residentFields = {
  name: nameSchema,
  birthDate: birthDateSchema,
  gender: z.enum(Gender, { error: 'Chọn giới tính.' }),
  identity: optionalText(identitySchema),
  phone: optionalText(phoneSchema),
  email: optionalText(
    z.email({ error: 'Email không hợp lệ.' }).trim().toLowerCase().max(254),
  ),
  householdId: z.uuid({ error: 'Chọn hộ khẩu.' }),
  relationship: optionalText(
    z.string().trim().max(50, 'Quan hệ với chủ hộ tối đa 50 ký tự.'),
  ),
  status: z.enum(ResidentStatus, { error: 'Chọn trạng thái cư trú.' }),
};

/* ---------- Request ---------- */

export const createResidentSchema = z.object({
  ...residentFields,
  status: residentFields.status.default(ResidentStatus.active),
});
export type CreateResident = z.infer<typeof createResidentSchema>;

export const updateResidentSchema = z
  .object(residentFields)
  .partial()
  .refine(
    (body) => Object.values(body).some((value) => value !== undefined),
    'Không có trường nào để cập nhật.',
  );
export type UpdateResident = z.infer<typeof updateResidentSchema>;

export const listResidentsQuerySchema = paginationQuerySchema.extend({
  /** Tìm theo họ tên, CCCD hoặc SĐT, không dấu. */
  search: z.string().trim().max(100).optional(),
  householdId: z.uuid().optional(),
  status: z.enum(ResidentStatus).optional(),
});
export type ListResidentsQuery = z.infer<typeof listResidentsQuerySchema>;

/* ---------- Response ---------- */

export const residentResponseSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  /** YYYY-MM-DD */
  birthDate: z.iso.date(),
  gender: z.enum(Gender),
  identity: z.string().nullable(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  householdId: z.uuid(),
  householdCode: z.string(),
  relationship: z.string().nullable(),
  status: z.enum(ResidentStatus),
  /** Đang là chủ hộ của hộ mình. */
  isHead: z.boolean(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type ResidentResponse = z.infer<typeof residentResponseSchema>;

export const residentListResponseSchema = paginatedSchema(
  residentResponseSchema,
);
