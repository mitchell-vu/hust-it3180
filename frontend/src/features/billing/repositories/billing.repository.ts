import type { Fee, FeeDraft } from "../models/billing.model";

export interface BillingRepository {
    list(): Promise<Fee[]>;
    save(draft: FeeDraft, id?: string): Promise<Fee[]>;
    remove(id: string): Promise<Fee[]>;
    collect(feeId: string, householdId: string, amount: string): Promise<Fee[]>;
}
