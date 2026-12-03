import type {
    DebtRow,
    FeeReport,
    PaymentReport,
    PaymentReportFilter,
    ReportApartment,
    ReportFilter,
    Statement,
    StatementFilter,
} from "../models/billing-report.model";
import type { Fee, FeeDraft, FeeListQuery, FeePage, ParkingRates, Payment, PaymentDraft, Receipt, UtilityApartment } from "../models/billing.model";
import type { FeeNotices, NoticeKind, OnlinePayment, OnlinePaymentStatus, PaymentSettings, SendResult } from "../models/notice.model";

/**
 * Thu phí và thống kê (backend NestJS):
 *  - GET    /fees?search=&page=&pageSize=          → list (một trang)
 *  - GET    /fees/:id                              → get
 *  - POST   /fees, PATCH /fees/:id                 → save
 *  - DELETE /fees/:id                              → remove
 *  - POST   /fees/:id/charges/sync                 → syncCharges
 *  - POST   /fees/:id/payments                     → collect
 *  - POST   /fees/:id/payments/:paymentId/void     → voidPayment
 *  - GET    /fees/:id/payments/:paymentId/receipt  → receipt
 *  - PUT    /fees/:id/charges                      → setUtilityAmounts (thu hộ)
 *  - GET    /apartments                            → utilityApartments (danh sách căn để nhập số tiền thu hộ)
 *  - GET    /settings/parking-rates, PUT ...       → getParkingRates / saveParkingRates
 *  - GET    /settings/payment, PUT ...             → getPaymentSettings / savePaymentSettings (VietQR)
 *  - GET    /fees/:id/notices, POST .../send       → notices / sendNotices
 *  - GET    /online-payments, POST /online-payments/:id/assign | /ignore
 *  - GET    /reports/fees | /reports/debts | /reports/apartments | /reports/apartments/:id | /reports/payments
 */
export interface BillingRepository {
    list(query: FeeListQuery): Promise<FeePage>;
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
    /** Biên lai của một lần nộp (kể cả giao dịch đã huỷ). */
    receipt(feeId: string, paymentId: string): Promise<Receipt>;

    /** Thu hộ: lưu số tiền từng căn (theo id căn hộ; ô trống = không phát sinh). Lỗi theo id căn hộ. @throws ValidationError */
    setUtilityAmounts(id: string, amounts: Record<string, string>): Promise<Fee>;
    utilityApartments(): Promise<UtilityApartment[]>;

    getParkingRates(): Promise<ParkingRates>;
    /** Áp dụng cho các đợt phí gửi xe lập sau khi lưu; đợt cũ giữ đơn giá lúc lập. @throws ValidationError */
    saveParkingRates(rates: ParkingRates): Promise<ParkingRates>;

    feeReport(filter: ReportFilter): Promise<FeeReport>;
    debtReport(filter: ReportFilter): Promise<DebtRow[]>;
    reportApartments(): Promise<ReportApartment[]>;
    /** Đối soát: giao dịch theo ngày thu thực tế. */
    paymentReport(filter: PaymentReportFilter): Promise<PaymentReport>;
    /** Bảng kê một căn theo loại và khoảng kỳ. */
    statement(apartmentId: string, filter: StatementFilter): Promise<Statement>;

    /** Tài khoản nhận tiền cho mã VietQR; `undefined` = chưa cấu hình. */
    getPaymentSettings(): Promise<PaymentSettings | undefined>;
    /** @throws ValidationError */
    savePaymentSettings(settings: PaymentSettings): Promise<PaymentSettings>;
    /** Phiếu thông báo của đợt (mặc định chỉ căn còn phải nộp), hoặc của một căn. */
    notices(feeId: string, options?: { apartmentId?: string; unpaidOnly?: boolean }): Promise<FeeNotices>;
    /** Gửi email thông báo / nhắc nợ; bỏ trống `apartmentIds` = mọi căn phù hợp. */
    sendNotices(feeId: string, kind: NoticeKind, apartmentIds?: string[]): Promise<SendResult>;

    onlinePayments(status?: OnlinePaymentStatus): Promise<OnlinePayment[]>;
    /** Gán giao dịch chưa khớp vào một căn của đợt thu. @throws ValidationError */
    assignOnlinePayment(id: string, feeId: string, apartmentId: string): Promise<OnlinePayment>;
    ignoreOnlinePayment(id: string, note: string): Promise<OnlinePayment>;
}
