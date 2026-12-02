import { ApiResidenceRepository } from "./repositories/api-residence.repository";
import type { ResidenceRepository } from "./repositories/residence.repository";

export const residenceRepository: ResidenceRepository = new ApiResidenceRepository();
