import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getErrorMessage } from "@/core/errors";
import { usePagination } from "@/core/use-pagination";
import { billingRepository } from "../billing.container";
import { billingKeys } from "../billing.queries";
import { type FeeRow, type Payment, type PaymentDraft, validatePayment } from "../models/billing.model";
import { useBillingViewModel } from "./use-billing-view-model";

const EMPTY_PAYMENT: PaymentDraft = { amount: "", payer: "", note: "" };

export const useFeeLedgerViewModel = () => {
    const billing = useBillingViewModel();
    const [feeId, setFeeId] = useState("");
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("all");
    const [apartmentId, setApartmentId] = useState<string>();
    const [draft, setDraft] = useState(EMPTY_PAYMENT);
    const [voiding, setVoiding] = useState<Payment>();
    const [reason, setReason] = useState("");
    const [isOpen, setOpen] = useState(false);

    // Danh sách chỉ có số tổng hợp; số liệu từng căn và giao dịch của đợt đang chọn tải riêng.
    const selectedId = (billing.fees.find((item) => item.id === feeId) ?? billing.fees[0])?.id;
    const feeQuery = useQuery({
        queryKey: billingKeys.fee(selectedId ?? ""),
        queryFn: () => billingRepository.get(selectedId!),
        enabled: !!selectedId,
    });
    const fee = feeQuery.data;
    const query = search.trim().toLocaleLowerCase("vi");
    const allRows = fee?.rows ?? [];
    const rows = allRows.filter((row) => {
        const matches = [row.householdCode, row.apartmentCode, row.owner].some((value) => value.toLocaleLowerCase("vi").includes(query));
        const byStatus = status === "all" || (status === "overdue" ? row.overdue : row.completed === (status === "completed"));
        return matches && byStatus;
    });
    const page = usePagination(rows);
    // Lấy lại dòng từ dữ liệu mới nhất để số tiền và lịch sử cập nhật ngay sau mỗi thao tác.
    const row = allRows.find((item) => item.apartmentId === apartmentId);
    const entries = fee && row ? fee.payments.filter((entry) => entry.apartmentId === row.apartmentId) : [];

    return {
        ...billing,
        loading: billing.loading || (!!selectedId && feeQuery.isPending),
        error: billing.error ?? (feeQuery.isError && !fee ? getErrorMessage(feeQuery.error) : undefined),
        retry: () => {
            billing.retry();
            void feeQuery.refetch();
        },
        feeId: selectedId ?? "",
        fee,
        setFeeId,
        rows,
        pageRows: page.items,
        pagination: page.pagination,
        search,
        setSearch,
        status,
        setStatus,
        clearFilters: () => {
            setSearch("");
            setStatus("all");
        },
        row,
        entries,
        isOpen,
        draft,
        change: (patch: Partial<PaymentDraft>) => {
            setDraft((current) => ({ ...current, ...patch }));
            billing.clearErrors();
        },
        voiding,
        reason,
        setReason: (value: string) => {
            setReason(value);
            billing.clearErrors();
        },
        startVoid: (payment: Payment) => {
            setVoiding(payment);
            setReason("");
            billing.clearErrors();
        },
        cancelVoid: () => {
            setVoiding(undefined);
            billing.clearErrors();
        },
        openPayment: (target: FeeRow) => {
            if (!fee) return;
            setApartmentId(target.apartmentId);
            setDraft({ amount: fee.type === "contribution" ? String(fee.rate) : String(target.remaining), payer: target.owner, note: "" });
            setVoiding(undefined);
            billing.clearErrors();
            setOpen(true);
        },
        close: () => setOpen(false),
        submit: async () => {
            if (!isOpen || !fee || !row) return;
            if (voiding) {
                if (await billing.voidPayment(fee.id, voiding.id, reason)) {
                    // Số còn phải thu tăng lại đúng bằng giao dịch vừa huỷ.
                    if (fee.type !== "contribution") setDraft((current) => ({ ...current, amount: String(row.remaining + voiding.amount) }));
                    setVoiding(undefined);
                }
                return;
            }
            if (await billing.collect(fee.id, row.apartmentId, draft, () => validatePayment(fee, row.apartmentId, draft))) setOpen(false);
        },
    };
};
