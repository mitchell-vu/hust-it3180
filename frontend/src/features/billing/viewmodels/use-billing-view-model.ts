import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ValidationError, getErrorMessage } from "@/core/errors";
import { toast } from "@/core/toast";
import { billingRepository } from "../billing.container";
import { billingKeys } from "../billing.queries";
import { type FeeDraft, type PaymentDraft, validateFee, validateVoidReason } from "../models/billing.model";

/**
 * Phần dùng chung của màn khoản thu và màn thu phí: danh sách đợt thu + các thao tác ghi.
 * Ghi xong thì tải lại mọi dữ liệu thu phí (danh sách, chi tiết đợt, thống kê).
 */
export const useBillingViewModel = () => {
    const queryClient = useQueryClient();
    const feesQuery = useQuery({ queryKey: billingKeys.fees(), queryFn: () => billingRepository.list() });
    const fees = feesQuery.data ?? [];
    const [errors, setErrors] = useState<Partial<Record<string, string>>>({});

    const mutation = useMutation({
        mutationFn: (run: () => Promise<unknown>) => run(),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: billingKeys.all }),
    });

    /** Chạy một thao tác ghi: lỗi theo trường hiện dưới ô nhập, lỗi khác hiện toast. Trả về true nếu thành công. */
    const commit = async <T>(run: () => Promise<T>, message: string | ((result: T) => string)) => {
        if (mutation.isPending) return false;
        setErrors({});
        try {
            const result = (await mutation.mutateAsync(run)) as T;
            toast.add({ type: "success", title: typeof message === "string" ? message : message(result) });
            return true;
        } catch (reason) {
            if (reason instanceof ValidationError) setErrors(reason.fieldErrors);
            else toast.add({ type: "error", title: "Không thực hiện được", description: getErrorMessage(reason) });
            return false;
        }
    };

    return {
        fees,
        error: feesQuery.isError && !feesQuery.data ? getErrorMessage(feesQuery.error) : undefined,
        loading: feesQuery.isPending,
        busy: mutation.isPending,
        errors,
        clearErrors: () => setErrors({}),
        retry: () => void feesQuery.refetch(),
        save: (draft: FeeDraft, id?: string) =>
            commit(async () => {
                validateFee(draft, fees, id);
                return billingRepository.save(draft, id);
            }, "Đã lưu khoản thu"),
        remove: (id: string) => commit(() => billingRepository.remove(id), "Đã xóa khoản thu"),
        setUtilityAmounts: (id: string, amounts: Record<string, string>) =>
            commit(() => billingRepository.setUtilityAmounts(id, amounts), "Đã lưu số tiền thu hộ"),
        syncCharges: (id: string) =>
            commit(
                () => billingRepository.syncCharges(id),
                ({ added }) => (added ? `Đã bổ sung ${added} căn hộ vào đợt thu` : "Đợt thu đã có đủ các căn hộ"),
            ),
        /** `validate` chạy trước khi gọi API (kiểm tra với số liệu đang hiển thị). */
        collect: (feeId: string, apartmentId: string, draft: PaymentDraft, validate: () => void) =>
            commit(async () => {
                validate();
                return billingRepository.collect(feeId, apartmentId, draft);
            }, "Đã ghi nhận thanh toán"),
        voidPayment: (feeId: string, paymentId: string, reason: string) =>
            commit(async () => {
                validateVoidReason(reason);
                return billingRepository.voidPayment(feeId, paymentId, reason);
            }, "Đã huỷ giao dịch"),
    };
};
