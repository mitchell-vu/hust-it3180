import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ValidationError, getErrorMessage } from "@/core/errors";
import { toast } from "@/core/toast";
import { usePagination } from "@/core/use-pagination";
import { billingRepository } from "../billing.container";
import { billingKeys } from "../billing.queries";
import { formatMoney } from "../models/billing.model";
import { ONLINE_PAYMENT_STATUSES, type OnlinePayment, type OnlinePaymentStatus } from "../models/notice.model";
import { useFeePicker } from "./use-fee-picker";

type Action = { type: "assign" | "ignore"; payment: OnlinePayment };

/** Giao dịch trực tuyến cổng thanh toán gửi về (UC-26): xem, gán giao dịch chưa khớp vào căn hộ hoặc bỏ qua. */
export const useOnlinePaymentsViewModel = (enabled: boolean) => {
    const queryClient = useQueryClient();
    const [status, setStatus] = useState<OnlinePaymentStatus | "all">("unmatched");
    const [action, setAction] = useState<Action>();
    const [apartmentId, setApartmentId] = useState("");
    const [note, setNote] = useState("");
    const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
    const picker = useFeePicker();

    const query = useQuery({
        queryKey: billingKeys.onlinePayments(status),
        queryFn: () => billingRepository.onlinePayments(status === "all" ? undefined : status),
        enabled,
        placeholderData: keepPreviousData,
    });
    const pendingQuery = useQuery({
        queryKey: billingKeys.onlinePayments("unmatched"),
        queryFn: () => billingRepository.onlinePayments("unmatched"),
        enabled,
    });
    const assigning = action?.type === "assign";
    const feeQuery = useQuery({
        queryKey: billingKeys.fee(picker.feeId),
        queryFn: () => billingRepository.get(picker.feeId),
        enabled: assigning && !!picker.feeId,
    });
    const items = query.data ?? [];
    const page = usePagination(items);
    const mutation = useMutation({
        mutationFn: (run: () => Promise<OnlinePayment>) => run(),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: billingKeys.all }),
    });
    const close = () => {
        setAction(undefined);
        setErrors({});
    };

    return {
        loading: query.isPending,
        error: query.isError && !query.data ? getErrorMessage(query.error) : undefined,
        retry: () => void query.refetch(),
        status,
        setStatus: (value: string) => setStatus(value as OnlinePaymentStatus | "all"),
        statusItems: [{ id: "all", label: "Tất cả trạng thái" }, ...Object.entries(ONLINE_PAYMENT_STATUSES).map(([id, label]) => ({ id, label }))],
        items,
        pageItems: page.items,
        pagination: page.pagination,
        pendingCount: pendingQuery.data?.length ?? 0,
        action,
        busy: mutation.isPending,
        errors,
        picker,
        apartmentId,
        setApartmentId: (id: string) => {
            setApartmentId(id);
            setErrors({});
        },
        apartmentItems: (feeQuery.data?.rows ?? []).map((row) => ({
            id: row.apartmentId,
            label: `${row.apartmentCode}${row.owner ? " · " + row.owner : ""} — còn ${formatMoney(row.remaining)}`,
        })),
        apartmentsLoading: assigning && feeQuery.isFetching,
        note,
        setNote,
        startAssign: (payment: OnlinePayment) => {
            setApartmentId("");
            setErrors({});
            setAction({ type: "assign", payment });
        },
        startIgnore: (payment: OnlinePayment) => {
            setNote("");
            setErrors({});
            setAction({ type: "ignore", payment });
        },
        close,
        submit: async () => {
            if (!action || mutation.isPending) return;
            const { payment } = action;
            if (action.type === "assign" && !apartmentId) {
                setErrors({ apartmentId: "Chọn căn hộ." });
                return;
            }
            try {
                await mutation.mutateAsync(() =>
                    action.type === "assign"
                        ? billingRepository.assignOnlinePayment(payment.id, picker.feeId, apartmentId)
                        : billingRepository.ignoreOnlinePayment(payment.id, note),
                );
                toast.add({ type: "success", title: action.type === "assign" ? "Đã ghi nhận giao dịch vào căn hộ" : "Đã bỏ qua giao dịch" });
                close();
            } catch (reason) {
                if (reason instanceof ValidationError) setErrors(reason.fieldErrors);
                else toast.add({ type: "error", title: "Không thực hiện được", description: getErrorMessage(reason) });
            }
        },
    };
};
