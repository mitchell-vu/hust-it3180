import {
  toDateOnly,
  todayInVietnam,
} from '../../common/validation/validation.js';
import type { VehicleRow } from './vehicles.repository.js';
import type { VehicleResponse } from './vehicles.schemas.js';

export const toVehicleResponse = (
  row: VehicleRow,
  today = todayInVietnam(),
): VehicleResponse => ({
  id: row.id,
  plate: row.plate,
  type: row.type,
  apartmentId: row.apartmentId,
  apartmentCode: row.apartment.code,
  ownerName: row.ownerName,
  startDate: toDateOnly(row.startDate),
  endDate: row.endDate ? toDateOnly(row.endDate) : null,
  active: !row.endDate || row.endDate >= today,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});
