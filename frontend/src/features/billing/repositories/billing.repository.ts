import type { DebtRow, FeeReport, ReportApartment, ReportFilter, Statement } from "../models/billing-report.model";
import type { Fee, FeeDraft, FeeSummary, Payment, PaymentDraft } from "../models/billing.model";

/**
 * Thu phí và thống kê (backend NestJS):
 *  - GET    /fees                                  → list
 *  - GET    /fees/:id                              → get
 *  - POST   /fees, PATCH /fees/:id                 → save
 *  - DELETE /fees/:id                              → remove
 *  - POST   /fees/:id/charges/sync                 → syncCharges
 *  - POST   /fees/:id/payments                     → collect
 *  - POST   /fees/:id/payments/:paymentId/void     → voidPayment
 *  - GET    /reports/fees | /reports/debts | /reports/apartments | /reports/apartments/:id
 */
export interface BillingRepository {
    list(): Promise<FeeSummary[]>;
    get(id: string): Promise<Fee>;
    /** @throws ValidationError */
    save(draft: FeeDraft, id?: string): Promise<Fee>;
    remove(id: string): Promise<void>;
    /** Bổ sung các căn hộ mới thêm sau khi lập đợt. Trả về số căn được thêm. */
    syncCharges(id: string): Promise<{ added: number }>;
    /** @throws ValidationError */
    collect(feeId: string, apartmentId: string, draft: PaymentDraft): Promise<Payment>;
    /** @throws ValidationError */
    voidPayment(feeId: string, paymentId: string, reason: string): Promise<Payment>;

    feeReport(filter: ReportFilter): Promise<FeeReport>;
    debtReport(filter: ReportFilter): Promise<DebtRow[]>;
    reportApartments(): Promise<ReportApartment[]>;
    statement(apartmentId: string, filter: ReportFilter): Promise<Statement>;
}
