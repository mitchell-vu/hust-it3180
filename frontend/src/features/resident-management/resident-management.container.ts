import { ApiApartmentRepository } from "./repositories/api-apartment.repository";
import { HybridResidenceRepository } from "./repositories/hybrid-residence.repository";
import type { ResidenceRepository } from "./repositories/residence.repository";

/** Căn hộ: API thật. Hộ khẩu / nhân khẩu / tạm trú: mock cho tới khi backend có API (xem HybridResidenceRepository). */
export const residenceRepository: ResidenceRepository = new HybridResidenceRepository(new ApiApartmentRepository());
