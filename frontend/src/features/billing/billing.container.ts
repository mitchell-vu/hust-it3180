import { ApiBillingRepository } from "./repositories/api-billing.repository";
import type { BillingRepository } from "./repositories/billing.repository";

export const billingRepository: BillingRepository = new ApiBillingRepository();
