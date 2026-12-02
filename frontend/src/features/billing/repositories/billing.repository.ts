import type { Fee, FeeDraft, PaymentDraft } from "../models/billing.model";

/**
 * Endpoint dự kiến (NestJS):
 *  - GET    /fees                                  → list
 *  - POST   /fees, PUT /fees/:id                   → save
 *  - DELETE /fees/:id                              → remove
 *  - POST   /fees/:id/charges/sync                 → syncCharges
 *  - POST   /fees/:id/payments                     → collect
 *  - POST   /fees/:id/payments/:paymentId/void     → voidPayment
 */
export interface BillingRepository {
    list(): Promise<Fee[]>;
    save(draft: FeeDraft, id?: string): Promise<Fee[]>;
    remove(id: string): Promise<Fee[]>;
    /** Bổ sung các căn hộ mới thêm sau khi lập đợt. Trả về số căn được thêm. */
    syncCharges(id: string): Promise<{ fees: Fee[]; added: number }>;
    collect(feeId: string, apartmentId: string, draft: PaymentDraft): Promise<Fee[]>;
    voidPayment(feeId: string, paymentId: string, reason: string): Promise<Fee[]>;
}
