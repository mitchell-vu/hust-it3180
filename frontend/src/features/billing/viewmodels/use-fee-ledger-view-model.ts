import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getErrorMessage } from "@/core/errors";
import { useDebouncedValue } from "@/core/use-debounced-value";
import { usePagination } from "@/core/use-pagination";
import { billingRepository } from "../billing.container";
import { billingKeys } from "../billing.queries";
import { type FeeBase, type FeeListQuery, type FeeRow, type Payment, type PaymentDraft, formatPeriod, validatePayment } from "../models/billing.model";
import { useBillingViewModel } from "./use-billing-view-model";
import type { ReceiptTarget } from "./use-receipt-view-model";

const EMPTY_PAYMENT: PaymentDraft = { amount: "", payer: "", note: "" };

/** Ô chọn khoản thu: tải 20 đợt mới nhất, gõ để tìm thêm theo tên ở backend. */
const FEE_OPTION_COUNT = 20;
const LATEST_FEES: FeeListQuery = { search: "", page: 1, pageSize: FEE_OPTION_COUNT };

const feeLabel = (fee: Pick<FeeBase, "name" | "period">) => `${fee.name} · ${formatPeriod(fee.period)}`;

export const useFeeLedgerViewModel = () => {
    const billing = useBillingViewModel();
    const [feeId, setFeeId] = useState("");
    // `undefined`: ô chọn đang hiện nhãn của khoản thu đã chọn (chưa gõ tìm).
    const [feeInput, setFeeInput] = useState<string>();
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("all");
    const [apartmentId, setApartmentId] = useState<string>();
    const [draft, setDraft] = useState(EMPTY_PAYMENT);
    const [voiding, setVoiding] = useState<Payment>();
    const [reason, setReason] = useState("");
    const [isOpen, setOpen] = useState(false);
    const [receipt, setReceipt] = useState<ReceiptTarget>();

    // Mặc định chọn đợt mới nhất. Số liệu từng căn và giao dịch của đợt đang chọn tải riêng.
    const latestQuery = useQuery({ queryKey: billingKeys.fees(LATEST_FEES), queryFn: () => billingRepository.list(LATEST_FEES) });
    const feeSearch = useDebouncedValue(feeInput?.trim() ?? "");
    const optionsQueryKey: FeeListQuery = { ...LATEST_FEES, search: feeSearch };
    const optionsQuery = useQuery({
        queryKey: billingKeys.fees(optionsQueryKey),
        queryFn: () => billingRepository.list(optionsQueryKey),
        placeholderData: keepPreviousData,
    });
    const selectedId = feeId || latestQuery.data?.items[0]?.id;
    const feeQuery = useQuery({
        queryKey: billingKeys.fee(selectedId ?? ""),
        queryFn: () => billingRepository.get(selectedId!),
        enabled: !!selectedId,
    });
    const fee = feeQuery.data;
    const knownFees = [...(optionsQuery.data?.items ?? []), ...(latestQuery.data?.items ?? []), ...(fee ? [fee] : [])];
    const selectedFee = knownFees.find((item) => item.id === selectedId);
    const selectedLabel = selectedFee ? feeLabel(selectedFee) : "";
    const feeOptions = (optionsQuery.data?.items ?? []).map((item) => ({ id: item.id, label: feeLabel(item) }));
    // Đợt đang chọn có thể không nằm trong kết quả tìm: vẫn giữ để ô hiện đúng nhãn.
    if (selectedId && !feeOptions.some((option) => option.id === selectedId)) feeOptions.unshift({ id: selectedId, label: selectedLabel });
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
        loading: latestQuery.isPending || (!!selectedId && feeQuery.isPending),
        error:
            latestQuery.isError && !latestQuery.data
                ? getErrorMessage(latestQuery.error)
                : feeQuery.isError && !fee
                  ? getErrorMessage(feeQuery.error)
                  : undefined,
        retry: () => {
            void latestQuery.refetch();
            void feeQuery.refetch();
        },
        hasFees: !!latestQuery.data?.total,
        feeId: selectedId ?? "",
        feeInput: feeInput ?? selectedLabel,
        feeOptions,
        feeOptionsLoading: optionsQuery.isFetching,
        setFeeInput: (value: string) => setFeeInput(value === selectedLabel ? undefined : value),
        selectFee: (id: string) => {
            setFeeId(id);
            setFeeInput(undefined);
        },
        fee,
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
        receipt,
        openReceipt: (payment: Payment) => fee && setReceipt({ feeId: fee.id, paymentId: payment.id }),
        closeReceipt: () => setReceipt(undefined),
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
            const payment = await billing.collect(fee.id, row.apartmentId, draft, () => validatePayment(fee, row.apartmentId, draft));
            if (payment) {
                // Ghi xong thì mở biên lai để in ngay (UC-19).
                setOpen(false);
                setReceipt({ feeId: fee.id, paymentId: payment.id });
            }
        },
    };
};
