import { z } from 'zod';
import { ResidenceKind } from '../../generated/prisma/enums.js';
import {
  paginatedSchema,
  paginationQuerySchema,
} from '../../common/pagination/pagination.js';
import { uuidParamSchema } from '../../common/validation/validation.js';

export const listResidenceHistoryQuerySchema = paginationQuerySchema.extend({
  kind: z.enum(ResidenceKind, { error: 'Loại hồ sơ không hợp lệ.' }),
  recordId: uuidParamSchema,
});
export type ListResidenceHistoryQuery = z.infer<
  typeof listResidenceHistoryQuerySchema
>;

export const residenceChangeResponseSchema = z.object({
  id: z.uuid(),
  kind: z.enum(ResidenceKind),
  recordId: z.uuid(),
  action: z.enum(['created', 'updated', 'deleted']),
  /** Hồ sơ trước / sau thay đổi, cùng dạng response của API tương ứng (null khi thêm / xoá). */
  before: z.record(z.string(), z.unknown()).nullable(),
  after: z.record(z.string(), z.unknown()).nullable(),
  actor: z.object({ id: z.uuid(), name: z.string() }).nullable(),
  at: z.iso.datetime(),
});
export type ResidenceChangeResponse = z.infer<
  typeof residenceChangeResponseSchema
>;

export const residenceHistoryListSchema = paginatedSchema(
  residenceChangeResponseSchema,
);
