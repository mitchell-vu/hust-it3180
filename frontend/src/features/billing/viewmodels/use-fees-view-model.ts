import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getErrorMessage } from "@/core/errors";
import { useDebouncedValue } from "@/core/use-debounced-value";
import { useServerPagination } from "@/core/use-pagination";
import { billingRepository } from "../billing.container";
import { billingKeys } from "../billing.queries";
import { EMPTY_FEE, type FeeDraft, type FeeListQuery, type FeeSummary, type UtilityImport, parseUtilityCsv, todayIso } from "../models/billing.model";
import { useBillingViewModel } from "./use-billing-view-model";

const toDraft = (fee?: FeeSummary): FeeDraft =>
    fee
        ? { name: fee.name, type: fee.type, period: fee.period, rate: String(fee.rate), dueDate: fee.dueDate, description: fee.description }
        : { ...EMPTY_FEE, period: todayIso().slice(0, 7) };

export const useFeesViewModel = () => {
    const billing = useBillingViewModel();
    const [search, setSearch] = useState("");
    const [modal, setModal] = useState<{ type: "edit" | "remove" | "amounts"; fee?: FeeSummary }>();
    // Nhập số tiền thu hộ (UC-V08 / UC-V09): bảng = số tiền đã lưu của đợt, đè lên bởi những gì vừa nhập / import.
    const [amountEdits, setAmountEdits] = useState<Record<string, string>>({});
    const [importResult, setImportResult] = useState<UtilityImport>();
    const [isOpen, setOpen] = useState(false);
    const [draft, setDraft] = useState(EMPTY_FEE);
    const paging = useServerPagination();
    const searchTerm = useDebouncedValue(search.trim());
    // Chỉ tải trang đang xem; tìm theo tên khoản thu ở backend.
    const listQuery: FeeListQuery = { search: searchTerm, page: paging.page, pageSize: paging.pageSize };
    const feesQuery = useQuery({
        queryKey: billingKeys.fees(listQuery),
        queryFn: () => billingRepository.list(listQuery),
        placeholderData: keepPreviousData,
    });
    const pagination = paging.toPagination(feesQuery.data);
    const amountsFeeId = modal?.type === "amounts" && isOpen ? modal.fee?.id : undefined;
    // Danh sách căn lấy từ /apartments (kế toán không có quyền xem hộ khẩu / nhân khẩu).
    const apartmentsQuery = useQuery({
        queryKey: billingKeys.utilityApartments(),
        queryFn: () => billingRepository.utilityApartments(),
        enabled: !!amountsFeeId,
    });
    const feeDetail = useQuery({
        queryKey: billingKeys.fee(amountsFeeId ?? ""),
        queryFn: () => billingRepository.get(amountsFeeId!),
        enabled: !!amountsFeeId,
    });
    const savedAmounts = Object.fromEntries((feeDetail.data?.rows ?? []).map((row) => [row.apartmentId, String(row.due)]));
    const amounts = { ...savedAmounts, ...amountEdits };
    const amountsReady = !!apartmentsQuery.data && !!feeDetail.data;
    const amountsError = apartmentsQuery.error ?? feeDetail.error;

    const openAmounts = (fee: FeeSummary) => {
        setModal({ type: "amounts", fee });
        setAmountEdits({});
        setImportResult(undefined);
        billing.clearErrors();
        setOpen(true);
    };
    const open = (type: "edit" | "remove", fee?: FeeSummary) => {
        setModal({ type, fee });
        setDraft(toDraft(fee));
        billing.clearErrors();
        setOpen(true);
    };

    return {
        ...billing,
        loading: feesQuery.isPending,
        fetching: feesQuery.isFetching,
        error: feesQuery.isError && !feesQuery.data ? getErrorMessage(feesQuery.error) : undefined,
        retry: () => void feesQuery.refetch(),
        search,
        setSearch: (value: string) => {
            setSearch(value);
            paging.reset();
        },
        total: feesQuery.data?.total ?? 0,
        fees: feesQuery.data?.items ?? [],
        pagination,
        modal,
        isOpen,
        draft,
        open,
        close: () => setOpen(false),
        change: (patch: Partial<FeeDraft>) => {
            setDraft((current) => ({ ...current, ...patch }));
            billing.clearErrors();
        },
        saveDraft: async () => {
            if (isOpen && modal?.type === "edit" && (await billing.save(draft, modal.fee?.id))) setOpen(false);
        },
        apartments: apartmentsQuery.data,
        amountsReady,
        amountsError: amountsError ? getErrorMessage(amountsError) : undefined,
        /** Căn đã nộp tiền (chưa huỷ): khoá ô nhập. */
        paidApartments: new Set((feeDetail.data?.rows ?? []).filter((row) => row.paid > 0).map((row) => row.apartmentId)),
        amounts,
        importResult,
        openAmounts,
        changeAmount: (apartmentId: string, value: string) => {
            setAmountEdits((current) => ({ ...current, [apartmentId]: value }));
            billing.clearErrors();
        },
        importCsv: async (file: File) => {
            if (!apartmentsQuery.data) return;
            const result = parseUtilityCsv(await file.text(), apartmentsQuery.data);
            setAmountEdits((current) => ({ ...current, ...result.amounts }));
            setImportResult(result);
            billing.clearErrors();
        },
        saveAmounts: async () => {
            if (isOpen && modal?.type === "amounts" && modal.fee && (await billing.setUtilityAmounts(modal.fee.id, amounts))) setOpen(false);
        },
        confirmRemove: async () => {
            if (isOpen && modal?.type === "remove" && modal.fee && (await billing.remove(modal.fee.id))) setOpen(false);
        },
    };
};
