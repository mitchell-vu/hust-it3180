import type { Apartment } from '../../generated/prisma/client.js';
import type { ApartmentResponse } from './apartments.schemas.js';

export const toApartmentResponse = (
  apartment: Apartment,
): ApartmentResponse => ({
  id: apartment.id,
  code: apartment.code,
  floor: apartment.floor,
  // DECIMAL(8,2) → number: tối đa 8 chữ số nên không mất độ chính xác.
  area: apartment.area.toNumber(),
  ownerName: apartment.ownerName,
  ownerPhone: apartment.ownerPhone,
  status: apartment.status,
  createdAt: apartment.createdAt.toISOString(),
  updatedAt: apartment.updatedAt.toISOString(),
});
