import { useState } from "react";
import { downloadCsv } from "@/core/csv";
import { usePagination } from "@/core/use-pagination";
import {
    debtsCsv,
    feeSummaryCsv,
    getApartmentStatement,
    getApartments,
    getDebts,
    getFeeSummaries,
    getReportTotals,
    statementCsv,
} from "../models/billing-report.model";
import { FEE_TYPES, formatPeriod, todayIso } from "../models/billing.model";
import { useBillingViewModel } from "./use-billing-view-model";

export type ReportTab = "fees" | "debts" | "apartment";

export const REPORT_TABS: { id: ReportTab; label: string }[] = [
    { id: "fees", label: "Theo khoản thu" },
    { id: "debts", label: "Công nợ" },
    { id: "apartment", label: "Theo căn hộ" },
];

export const useReportsViewModel = () => {
    const billing = useBillingViewModel();
    const [tab, setTab] = useState<ReportTab>("fees");
    const [period, setPeriod] = useState("all");
    const [type, setType] = useState("all");
    const [apartmentId, setApartmentId] = useState("");
    const today = todayIso();

    const periods = [...new Set(billing.fees.map((fee) => fee.period))].sort().reverse();
    const fees = billing.fees.filter((fee) => (period === "all" || fee.period === period) && (type === "all" || fee.type === type));
    const apartments = getApartments(billing.fees);
    const apartment = apartments.find((item) => item.id === apartmentId) ?? apartments[0];
    const statement = apartment ? getApartmentStatement(fees, apartment.id, today) : [];
    const summaries = getFeeSummaries(fees, today);
    const debts = getDebts(fees, today);
    const summaryPage = usePagination(summaries);
    const debtPage = usePagination(debts);
    const statementPage = usePagination(statement);
    const suffix = period === "all" ? "tat-ca-ky" : period;

    return {
        ...billing,
        today,
        tab,
        setTab,
        period,
        setPeriod,
        periodItems: [{ id: "all", label: "Tất cả kỳ thu" }, ...periods.map((id) => ({ id, label: "Kỳ " + formatPeriod(id) }))],
        type,
        setType,
        typeItems: [{ id: "all", label: "Tất cả loại" }, ...Object.entries(FEE_TYPES).map(([id, label]) => ({ id, label }))],
        fees,
        totals: getReportTotals(fees, today),
        summaries,
        debts,
        summaryPage,
        debtPage,
        statementPage,
        apartments,
        apartment,
        setApartmentId,
        statement,
        exportCsv: () => {
            if (tab === "fees") downloadCsv(`thong-ke-khoan-thu-${suffix}`, feeSummaryCsv(fees, today));
            else if (tab === "debts") downloadCsv(`cong-no-${suffix}`, debtsCsv(fees, today));
            else if (apartment) downloadCsv(`bang-ke-can-${apartment.label.split(" ")[0]}-${suffix}`, statementCsv(statement));
        },
    };
};
