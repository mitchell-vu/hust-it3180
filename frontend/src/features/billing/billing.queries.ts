import type { ReportFilter, StatementFilter } from "./models/billing-report.model";
import type { FeeListQuery } from "./models/billing.model";

/** Khoá cache TanStack Query của thu phí. Ghi bất kỳ (lập đợt, thu tiền, huỷ…) → invalidate `billingKeys.all`, thống kê cũng tải lại. */
export const billingKeys = {
    all: ["billing"] as const,
    fees: (query: FeeListQuery) => [...billingKeys.all, "fees", query] as const,
    fee: (id: string) => [...billingKeys.all, "fee", id] as const,
    parkingRates: () => [...billingKeys.all, "parking-rates"] as const,
    utilityApartments: () => [...billingKeys.all, "utility-apartments"] as const,
    feeReport: (filter: ReportFilter) => [...billingKeys.all, "reports", "fees", filter] as const,
    debtReport: (filter: ReportFilter) => [...billingKeys.all, "reports", "debts", filter] as const,
    reportApartments: () => [...billingKeys.all, "reports", "apartments"] as const,
    receipt: (paymentId: string) => [...billingKeys.all, "receipt", paymentId] as const,
    statement: (apartmentId: string, filter: StatementFilter) => [...billingKeys.all, "reports", "statement", apartmentId, filter] as const,
};
