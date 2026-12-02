import { FEE_TYPES, type Fee, type FeeRow, formatDate, formatMoney, formatPeriod, getFeeRows, getRowStatus, summarizeFee, todayIso } from "./billing.model";

/** Một dòng của bảng tổng hợp theo khoản thu. */
export const getFeeSummaries = (fees: Fee[], today = todayIso()) => fees.map((fee) => ({ fee, ...summarizeFee(fee, today) }));

/** Tổng cộng các khoản đã lọc. Đóng góp tự nguyện không có số phải thu nên chỉ cộng vào "đã thu". */
export const getReportTotals = (fees: Fee[], today = todayIso()) =>
    getFeeSummaries(fees, today).reduce(
        (total, item) => ({
            due: total.due + item.due,
            paid: total.paid + item.paid,
            remaining: total.remaining + item.remaining,
            overdue: total.overdue + item.overdue,
            contributed: total.contributed + (item.fee.type === "contribution" ? item.paid : 0),
        }),
        { due: 0, paid: 0, remaining: 0, overdue: 0, contributed: 0 },
    );

export interface DebtRow extends FeeRow {
    fee: Fee;
}

/** Các căn còn nợ phí bắt buộc, quá hạn lên đầu rồi đến hạn nộp sớm hơn. */
export const getDebts = (fees: Fee[], today = todayIso()): DebtRow[] =>
    fees
        .filter((fee) => fee.type !== "contribution")
        .flatMap((fee) => getFeeRows(fee, today).flatMap((row) => (row.remaining > 0 ? [{ ...row, fee }] : [])))
        .sort((a, b) => Number(b.overdue) - Number(a.overdue) || a.fee.dueDate.localeCompare(b.fee.dueDate) || a.apartmentCode.localeCompare(b.apartmentCode));

/** Bảng kê mọi khoản của một căn hộ (hoá đơn chi tiết theo hộ). */
export const getApartmentStatement = (fees: Fee[], apartmentId: string, today = todayIso()) =>
    fees.flatMap((fee) => {
        const row = getFeeRows(fee, today).find((item) => item.apartmentId === apartmentId);
        if (!row) return [];
        return [{ ...row, fee, payments: fee.payments.filter((payment) => payment.apartmentId === apartmentId) }];
    });
export type StatementRow = ReturnType<typeof getApartmentStatement>[number];

export const getApartments = (fees: Fee[]) => {
    const apartments = new Map<string, { id: string; label: string }>();
    for (const fee of fees) {
        for (const charge of fee.charges) {
            if (!apartments.has(charge.apartmentId)) {
                apartments.set(charge.apartmentId, {
                    id: charge.apartmentId,
                    label: charge.apartmentCode + (charge.householdCode ? ` · ${charge.householdCode}` : "") + (charge.owner ? ` · ${charge.owner}` : ""),
                });
            }
        }
    }
    return [...apartments.values()].sort((a, b) => a.label.localeCompare(b.label));
};

/* ------------------------------ Dữ liệu xuất CSV ------------------------------ */

const money = (amount: number) => String(amount);

export const feeSummaryCsv = (fees: Fee[], today = todayIso()) => [
    ["Khoản thu", "Loại", "Kỳ thu", "Hạn nộp", "Phải thu (đ)", "Đã thu (đ)", "Còn lại (đ)", "Căn đã nộp đủ / đã đóng góp", "Tổng số căn", "Căn quá hạn"],
    ...getFeeSummaries(fees, today).map(({ fee, due, paid, remaining, completed, count, overdue }) => [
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

export const debtsCsv = (fees: Fee[], today = todayIso()) => [
    ["Căn hộ", "Hộ khẩu", "Chủ sở hữu", "Khoản thu", "Kỳ thu", "Hạn nộp", "Phải thu (đ)", "Đã thu (đ)", "Còn nợ (đ)", "Trạng thái"],
    ...getDebts(fees, today).map((row) => [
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
