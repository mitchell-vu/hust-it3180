import { z } from 'zod';
import {
  paginatedSchema,
  paginationQuerySchema,
} from '../../common/pagination/pagination.js';
import { ResidenceKind } from '../../generated/prisma/enums.js';

export const listResidenceChangesSchema = paginationQuerySchema.extend({
  kind: z.enum(ResidenceKind).optional(),
  recordId: z.uuid('Mã hồ sơ không hợp lệ.').optional(),
});
export type ListResidenceChanges = z.infer<typeof listResidenceChangesSchema>;

export const residenceChangeListSchema = paginatedSchema(
  z.object({
    id: z.uuid(),
    kind: z.enum(ResidenceKind),
    recordId: z.uuid(),
    actorId: z.uuid(),
    /** Tên người thực hiện; `null` khi tài khoản đã bị xoá. */
    actorName: z.string().nullable(),
    at: z.iso.datetime(),
    before: z.json().nullable(),
    after: z.json().nullable(),
  }),
);
