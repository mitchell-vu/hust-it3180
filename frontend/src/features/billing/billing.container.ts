import { residenceRepository } from "@/features/resident-management";
import type { BillingRepository } from "./repositories/billing.repository";
import { MockBillingRepository } from "./repositories/mock-billing.repository";

export const billingRepository: BillingRepository = new MockBillingRepository(() => residenceRepository.list());
