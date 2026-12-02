import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { downloadCsv } from "@/core/csv";
import { getErrorMessage } from "@/core/errors";
import { usePagination } from "@/core/use-pagination";
import { billingRepository } from "../billing.container";
import { billingKeys } from "../billing.queries";
import { type ReportFilter, debtsCsv, feeSummaryCsv, statementCsv } from "../models/billing-report.model";
import { FEE_TYPES, type FeeType, formatPeriod, todayIso } from "../models/billing.model";

export type ReportTab = "fees" | "debts" | "apartment";

export const REPORT_TABS: { id: ReportTab; label: string }[] = [
    { id: "fees", label: "Theo khoản thu" },
    { id: "debts", label: "Công nợ" },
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
    const today = todayIso();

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
    const statementQuery = useQuery({
        queryKey: billingKeys.statement(apartment?.id ?? "", filter),
        queryFn: () => billingRepository.statement(apartment!.id, filter),
        placeholderData: keepPreviousData,
        enabled: tab === "apartment" && !!apartment,
    });

    const summaries = feeReport.data?.items ?? [];
    const debtRows = debts.data ?? [];
    const statement = statementQuery.data?.items ?? [];
    const summaryPage = usePagination(summaries);
    const debtPage = usePagination(debtRows);
    const statementPage = usePagination(statement);
    const current = tab === "fees" ? feeReport : tab === "debts" ? debts : apartmentsQuery.isPending ? apartmentsQuery : statementQuery;
    const failed = [feeReport, current].find((query) => query.isError && !query.data);
    const suffix = period === "all" ? "tat-ca-ky" : period;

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
        periodItems: [{ id: "all", label: "Tất cả kỳ thu" }, ...(feeReport.data?.periods ?? []).map((id) => ({ id, label: "Kỳ " + formatPeriod(id) }))],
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
        statementTotals: statementQuery.data?.totals ?? { due: 0, paid: 0, remaining: 0 },
        exportCsv: () => {
            if (tab === "fees") downloadCsv(`thong-ke-khoan-thu-${suffix}`, feeSummaryCsv(summaries));
            else if (tab === "debts") downloadCsv(`cong-no-${suffix}`, debtsCsv(debtRows));
            else if (apartment) downloadCsv(`bang-ke-can-${apartment.label.split(" ")[0]}-${suffix}`, statementCsv(statement));
        },
    };
};
