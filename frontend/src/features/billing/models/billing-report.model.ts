import {
    FEE_TYPES,
    type FeeBase,
    type FeeRow,
    type FeeTotals,
    type FeeType,
    PAYMENT_SOURCES,
    type Payment,
    formatDate,
    formatMoney,
    formatPeriod,
    formatReceiptNo,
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

/** Bộ lọc đối soát theo ngày thu thực tế (`yyyy-mm-dd`, gồm hai đầu). */
export interface PaymentReportFilter {
    from: string;
    to: string;
    type?: FeeType;
}

/** Một giao dịch trong bảng đối soát. */
export interface ReconciliationRow extends Payment {
    fee: FeeBase;
    apartmentCode: string;
    householdCode: string;
    /** Rỗng: giao dịch tự ghi từ thanh toán trực tuyến. */
    collectedBy: string;
}

export interface AmountCount {
    amount: number;
    count: number;
}

export interface PaymentReport {
    /** Chỉ tính giao dịch còn hiệu lực; `voided` là số giao dịch đã huỷ. */
    totals: AmountCount & { voided: number };
    byDay: (AmountCount & { date: string })[];
    byType: (AmountCount & { type: FeeType })[];
    byCollector: (AmountCount & { collectedBy: string })[];
    /** Mới nhất trước, gồm cả giao dịch đã huỷ. */
    items: ReconciliationRow[];
}

/** Khoảng mặc định của màn đối soát: từ đầu tháng tới hôm nay. */
export const currentMonthRange = (today: string) => ({ from: today.slice(0, 8) + "01", to: today });

export const validatePaymentRange = ({ from, to }: Pick<PaymentReportFilter, "from" | "to">) => {
    if (!from || !to) return "Chọn ngày bắt đầu và kết thúc.";
    if (from > to) return "Ngày kết thúc phải sau hoặc trùng ngày bắt đầu.";
    if ((Date.parse(to) - Date.parse(from)) / 86_400_000 >= 366) return "Chỉ đối soát tối đa một năm mỗi lần.";
    return undefined;
};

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

const paidAtFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
export const formatPaidAt = (at: string) => paidAtFormat.format(new Date(at));

export const paymentsCsv = (rows: ReconciliationRow[]) => [
    [
        "Số biên lai",
        "Thời điểm thu",
        "Căn hộ",
        "Hộ khẩu",
        "Khoản thu",
        "Loại",
        "Kỳ thu",
        "Người nộp",
        "Số tiền (đ)",
        "Hình thức",
        "Người thu",
        "Trạng thái",
        "Lý do huỷ",
    ],
    ...rows.map((row) => [
        formatReceiptNo(row.receiptNo),
        formatPaidAt(row.at),
        row.apartmentCode,
        row.householdCode,
        row.fee.name,
        FEE_TYPES[row.fee.type],
        formatPeriod(row.fee.period),
        row.payer,
        money(row.amount),
        PAYMENT_SOURCES[row.source],
        row.collectedBy || "Hệ thống",
        row.voided ? "Đã huỷ" : "Hợp lệ",
        row.voided?.reason ?? "",
    ]),
];

export const formatPercent = (value: number, total: number) => (total ? Math.round((value * 100) / total) + "%" : "—");
export { formatMoney };
