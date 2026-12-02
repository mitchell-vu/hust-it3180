import { toDateOnly } from '../../common/validation/validation.js';
import type { StayRow } from './stays.repository.js';
import type { StayResponse } from './stays.schemas.js';

export const toStayResponse = (row: StayRow): StayResponse => ({
  id: row.id,
  type: row.type,
  residentId: row.residentId,
  residentName: row.resident?.name ?? null,
  guestName: row.guestName,
  guestIdentity: row.guestIdentity,
  startDate: toDateOnly(row.startDate),
  endDate: toDateOnly(row.endDate),
  address: row.address,
  reason: row.reason,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});
