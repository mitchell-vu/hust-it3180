import { toDateOnly } from '../../common/validation/validation.js';
import type { ResidentRow } from './residents.repository.js';
import type { ResidentResponse } from './residents.schemas.js';

export const toResidentResponse = (row: ResidentRow): ResidentResponse => ({
  id: row.id,
  name: row.name,
  birthDate: toDateOnly(row.birthDate),
  gender: row.gender,
  identity: row.identity,
  phone: row.phone,
  email: row.email,
  householdId: row.householdId,
  householdCode: row.household.code,
  relationship: row.relationship,
  status: row.status,
  isHead: row.headOf !== null,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});
