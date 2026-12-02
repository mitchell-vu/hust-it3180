import {
    FEE_TYPES,
    type FeeBase,
    type FeeRow,
    type FeeTotals,
    type FeeType,
    type Payment,
    formatDate,
    formatMoney,
    formatPeriod,
    getRowStatus,
} from "./billing.model";

/** Bộ lọc của màn thống kê. */
export interface ReportFilter {
    /** `yyyy-mm`, bỏ trống = mọi kỳ. */
    period?: string;
    type?: FeeType;
}

/** Bộ lọc bảng kê một căn hộ: khoảng kỳ (gồm hai đầu), bỏ trống = không giới hạn. */
export interface StatementFilter {
    type?: FeeType;
    fromPeriod?: string;
    toPeriod?: string;
}

export interface ReportTotals {
    /** Chỉ tính phí bắt buộc. */
    due: number;
    paid: number;
    remaining: number;
    overdue: number;
    /** Tổng tiền đóng góp tự nguyện đã thu. */
    contributed: number;
}

/** Một dòng của bảng tổng hợp theo khoản thu. */
export interface FeeSummaryRow extends FeeTotals {
    fee: FeeBase;
}

export interface FeeReport {
    /** Mọi kỳ đã có đợt thu (không theo bộ lọc), mới nhất trước. */
    periods: string[];
    totals: ReportTotals;
    items: FeeSummaryRow[];
}

/** Một căn còn nợ phí bắt buộc trong một đợt. */
export interface DebtRow extends FeeRow {
    fee: FeeBase;
}

/** Một dòng trong bảng kê của một căn hộ. */
export interface StatementRow extends FeeRow {
    fee: FeeBase;
    payments: Payment[];
}

export interface Statement {
    totals: { due: number; paid: number; remaining: number };
    items: StatementRow[];
}

export interface ReportApartment {
    id: string;
    label: string;
}

/* ------------------------------ Dữ liệu xuất CSV ------------------------------ */

const money = (amount: number) => String(amount);

export const feeSummaryCsv = (rows: FeeSummaryRow[]) => [
    ["Khoản thu", "Loại", "Kỳ thu", "Hạn nộp", "Phải thu (đ)", "Đã thu (đ)", "Còn lại (đ)", "Căn đã nộp đủ / đã đóng góp", "Tổng số căn", "Căn quá hạn"],
    ...rows.map(({ fee, due, paid, remaining, completed, count, overdue }) => [
        fee.name,
        FEE_TYPES[fee.type],
        formatPeriod(fee.period),
        formatDate(fee.dueDate),
        fee.type === "contribution" ? "" : money(due),
        money(paid),
        fee.type === "contribution" ? "" : money(remaining),
        String(completed),
        String(count),
        String(overdue),
    ]),
];

export const debtsCsv = (rows: DebtRow[]) => [
    ["Căn hộ", "Hộ khẩu", "Chủ sở hữu", "Khoản thu", "Kỳ thu", "Hạn nộp", "Phải thu (đ)", "Đã thu (đ)", "Còn nợ (đ)", "Trạng thái"],
    ...rows.map((row) => [
        row.apartmentCode,
        row.householdCode,
        row.owner,
        row.fee.name,
        formatPeriod(row.fee.period),
        formatDate(row.fee.dueDate),
        money(row.due),
        money(row.paid),
        money(row.remaining),
        getRowStatus(row.fee, row).label,
    ]),
];

export const statementCsv = (rows: StatementRow[]) => [
    ["Khoản thu", "Loại", "Kỳ thu", "Hạn nộp", "Phải thu (đ)", "Đã thu (đ)", "Còn lại (đ)", "Trạng thái"],
    ...rows.map((row) => [
        row.fee.name,
        FEE_TYPES[row.fee.type],
        formatPeriod(row.fee.period),
        formatDate(row.fee.dueDate),
        row.fee.type === "contribution" ? "" : money(row.due),
        money(row.paid),
        row.fee.type === "contribution" ? "" : money(row.remaining),
        getRowStatus(row.fee, row).label,
    ]),
];

export const formatPercent = (value: number, total: number) => (total ? Math.round((value * 100) / total) + "%" : "—");
export { formatMoney };
