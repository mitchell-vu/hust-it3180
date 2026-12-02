import type { HouseholdRow } from './households.repository.js';
import type { HouseholdResponse } from './households.schemas.js';

export const toHouseholdResponse = (row: HouseholdRow): HouseholdResponse => ({
  id: row.id,
  code: row.code,
  apartmentId: row.apartmentId,
  apartmentCode: row.apartment.code,
  headId: row.headId,
  headName: row.head?.name ?? null,
  memberCount: row._count.members,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});
