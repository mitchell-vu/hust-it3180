import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { downloadCsv } from "@/core/csv";
import { getErrorMessage } from "@/core/errors";
import { usePagination } from "@/core/use-pagination";
import { useAuthSession } from "@/features/auth";
import { billingRepository } from "../billing.container";
import { billingKeys } from "../billing.queries";
import {
    type PaymentReportFilter,
    type ReportFilter,
    type StatementFilter,
    type StatementRow,
    currentMonthRange,
    debtsCsv,
    feeSummaryCsv,
    paymentsCsv,
    statementCsv,
    validatePaymentRange,
} from "../models/billing-report.model";
import { FEE_TYPES, type FeeType, type Payment, formatPeriod, todayIso } from "../models/billing.model";
import type { ReceiptTarget } from "./use-receipt-view-model";

export type ReportTab = "fees" | "debts" | "payments" | "apartment";

export const REPORT_TABS: { id: ReportTab; label: string }[] = [
    { id: "fees", label: "Theo khoản thu" },
    { id: "debts", label: "Công nợ" },
    { id: "payments", label: "Đối soát" },
    { id: "apartment", label: "Theo căn hộ" },
];

/**
 * Thống kê do backend tính (cùng sổ thu với màn thu phí). Mỗi tab một query; chỉ tab đang mở mới tải.
 * Đổi bộ lọc thì giữ bảng cũ trong lúc tải số liệu mới (`keepPreviousData`).
 */
export const useReportsViewModel = () => {
    const [tab, setTab] = useState<ReportTab>("fees");
    const [period, setPeriod] = useState("all");
    const [type, setType] = useState("all");
    const [apartmentId, setApartmentId] = useState("");
    // Bảng kê theo căn: khoảng kỳ thay cho một kỳ (UC-21). "all" = không giới hạn đầu đó.
    const [fromPeriod, setFromPeriod] = useState("all");
    const [toPeriod, setToPeriod] = useState("all");
    const [paymentsOf, setPaymentsOf] = useState<StatementRow>();
    const [receipt, setReceipt] = useState<ReceiptTarget>();
    const { can } = useAuthSession();
    const today = todayIso();
    // Đối soát (UC-20): khoảng ngày thu thực tế, mặc định từ đầu tháng tới hôm nay.
    const [range, setRange] = useState(() => currentMonthRange(today));

    const filter: ReportFilter = {
        period: period === "all" ? undefined : period,
        type: type === "all" ? undefined : (type as FeeType),
    };

    // Tab tổng hợp luôn tải: dùng cho các thẻ tổng cộng và danh sách kỳ thu của bộ lọc.
    const feeReport = useQuery({
        queryKey: billingKeys.feeReport(filter),
        queryFn: () => billingRepository.feeReport(filter),
        placeholderData: keepPreviousData,
    });
    const debts = useQuery({
        queryKey: billingKeys.debtReport(filter),
        queryFn: () => billingRepository.debtReport(filter),
        placeholderData: keepPreviousData,
        enabled: tab === "debts",
    });
    const apartmentsQuery = useQuery({
        queryKey: billingKeys.reportApartments(),
        queryFn: () => billingRepository.reportApartments(),
        enabled: tab === "apartment",
    });
    const apartments = apartmentsQuery.data ?? [];
    const apartment = apartments.find((item) => item.id === apartmentId) ?? apartments[0];
    const rangeError = fromPeriod !== "all" && toPeriod !== "all" && fromPeriod > toPeriod ? "Đến kỳ phải sau hoặc trùng Từ kỳ." : undefined;
    const statementFilter: StatementFilter = {
        type: filter.type,
        fromPeriod: fromPeriod === "all" ? undefined : fromPeriod,
        toPeriod: toPeriod === "all" ? undefined : toPeriod,
    };
    const statementQuery = useQuery({
        queryKey: billingKeys.statement(apartment?.id ?? "", statementFilter),
        queryFn: () => billingRepository.statement(apartment!.id, statementFilter),
        placeholderData: keepPreviousData,
        enabled: tab === "apartment" && !!apartment && !rangeError,
    });

    const rangeInvalid = validatePaymentRange(range);
    const paymentFilter: PaymentReportFilter = { ...range, type: filter.type };
    const paymentsQuery = useQuery({
        queryKey: billingKeys.paymentReport(paymentFilter),
        queryFn: () => billingRepository.paymentReport(paymentFilter),
        placeholderData: keepPreviousData,
        enabled: tab === "payments" && !rangeInvalid,
    });

    const summaries = feeReport.data?.items ?? [];
    const debtRows = debts.data ?? [];
    const statement = statementQuery.data?.items ?? [];
    const summaryPage = usePagination(summaries);
    const debtPage = usePagination(debtRows);
    const statementPage = usePagination(statement);
    const paymentItems = paymentsQuery.data?.items ?? [];
    const paymentPage = usePagination(paymentItems);
    const current =
        tab === "fees"
            ? feeReport
            : tab === "debts"
              ? debts
              : tab === "payments"
                ? paymentsQuery
                : apartmentsQuery.isPending
                  ? apartmentsQuery
                  : statementQuery;
    const failed = [feeReport, current].find((query) => query.isError && !query.data);
    const suffix = period === "all" ? "tat-ca-ky" : period;
    const rangeSuffix =
        fromPeriod === "all" && toPeriod === "all" ? "tat-ca-ky" : `${fromPeriod === "all" ? "dau" : fromPeriod}-den-${toPeriod === "all" ? "nay" : toPeriod}`;
    const periods = feeReport.data?.periods ?? [];

    return {
        today,
        loading: feeReport.isPending || (current.isPending && current.fetchStatus !== "idle"),
        error: failed ? getErrorMessage(failed.error) : undefined,
        retry: () => {
            void feeReport.refetch();
            void current.refetch();
        },
        tab,
        setTab,
        period,
        setPeriod,
        periodItems: [{ id: "all", label: "Tất cả kỳ thu" }, ...periods.map((id) => ({ id, label: "Kỳ " + formatPeriod(id) }))],
        fromPeriod,
        setFromPeriod,
        toPeriod,
        setToPeriod,
        // Kỳ cũ trước trong ô "Từ kỳ", kỳ mới trước trong ô "Đến kỳ".
        fromItems: [{ id: "all", label: "Từ kỳ đầu tiên" }, ...[...periods].reverse().map((id) => ({ id, label: formatPeriod(id) }))],
        toItems: [{ id: "all", label: "Đến kỳ mới nhất" }, ...periods.map((id) => ({ id, label: formatPeriod(id) }))],
        rangeError,
        /** Số kỳ thu khác nhau trong bảng kê đang xem. */
        statementPeriods: new Set(statement.map((row) => row.fee.period)).size,
        type,
        setType,
        typeItems: [{ id: "all", label: "Tất cả loại" }, ...Object.entries(FEE_TYPES).map(([id, label]) => ({ id, label }))],
        totals: feeReport.data?.totals ?? { due: 0, paid: 0, remaining: 0, overdue: 0, contributed: 0 },
        summaries,
        debts: debtRows,
        summaryPage,
        debtPage,
        statementPage,
        apartments,
        apartment,
        setApartmentId,
        statement,
        range,
        setFrom: (from: string) => setRange((current) => ({ ...current, from })),
        setTo: (to: string) => setRange((current) => ({ ...current, to })),
        dateRangeError: rangeInvalid,
        paymentReport: paymentsQuery.data,
        paymentPage,
        /** Tổng tiền thu trực tuyến (còn hiệu lực) trong khoảng đang xem. */
        onlineAmount: paymentItems.filter((item) => item.source === "online" && !item.voided).reduce((sum, item) => sum + item.amount, 0),
        paymentsOf,
        openPayments: setPaymentsOf,
        closePayments: () => setPaymentsOf(undefined),
        /** Biên lai thuộc quyền thu phí; người chỉ xem báo cáo thì không mở được. */
        canViewReceipt: can("fees.manage"),
        receipt,
        openReceipt: (feeId: string, payment: Payment) => setReceipt({ feeId, paymentId: payment.id }),
        closeReceipt: () => setReceipt(undefined),
        statementTotals: statementQuery.data?.totals ?? { due: 0, paid: 0, remaining: 0 },
        exportCsv: () => {
            if (tab === "fees") downloadCsv(`thong-ke-khoan-thu-${suffix}`, feeSummaryCsv(summaries));
            else if (tab === "debts") downloadCsv(`cong-no-${suffix}`, debtsCsv(debtRows));
            else if (tab === "payments") downloadCsv(`doi-soat-${range.from}-den-${range.to}`, paymentsCsv(paymentItems));
            else if (apartment) downloadCsv(`bang-ke-can-${apartment.label.split(" ")[0]}-${rangeSuffix}`, statementCsv(statement));
        },
    };
};
