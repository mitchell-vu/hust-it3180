import { MockResidenceRepository } from "./repositories/mock-residence.repository";
import type { ResidenceRepository } from "./repositories/residence.repository";

export const residenceRepository: ResidenceRepository = new MockResidenceRepository();
