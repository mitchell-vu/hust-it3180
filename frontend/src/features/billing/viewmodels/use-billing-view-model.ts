import { useEffect, useState } from "react";
import { ValidationError, getErrorMessage } from "@/core/errors";
import { toast } from "@/core/toast";
import { billingRepository } from "../billing.container";
import type { Fee, FeeDraft, PaymentDraft } from "../models/billing.model";

export const useBillingViewModel = () => {
    const [fees, setFees] = useState<Fee[]>([]);
    const [error, setError] = useState<string>();
    const [loading, setLoading] = useState(true);
    const [attempt, setAttempt] = useState(0);
    const [busy, setBusy] = useState(false);
    const [errors, setErrors] = useState<Partial<Record<string, string>>>({});

    useEffect(() => {
        let active = true;
        billingRepository
            .list()
            .then(
                (data) => {
                    if (active) setFees(data);
                },
                (reason: unknown) => {
                    if (active) setError(getErrorMessage(reason));
                },
            )
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [attempt]);

    const commit = async (action: () => Promise<Fee[]>, message: string | ((fees: Fee[]) => string)) => {
        if (busy) return false;
        setBusy(true);
        setErrors({});
        try {
            const next = await action();
            setFees(next);
            toast.add({ type: "success", title: typeof message === "string" ? message : message(next) });
            return true;
        } catch (reason) {
            if (reason instanceof ValidationError) setErrors(reason.fieldErrors);
            else toast.add({ type: "error", title: "Không thực hiện được", description: getErrorMessage(reason) });
            return false;
        } finally {
            setBusy(false);
        }
    };

    return {
        fees,
        error,
        loading,
        busy,
        errors,
        clearErrors: () => setErrors({}),
        retry: () => {
            setError(undefined);
            setLoading(true);
            setAttempt((current) => current + 1);
        },
        save: (draft: FeeDraft, id?: string) => commit(() => billingRepository.save(draft, id), "Đã lưu khoản thu"),
        remove: (id: string) => commit(() => billingRepository.remove(id), "Đã xóa khoản thu"),
        syncCharges: (id: string) => {
            let added = 0;
            return commit(
                () =>
                    billingRepository.syncCharges(id).then((result) => {
                        added = result.added;
                        return result.fees;
                    }),
                () => (added ? `Đã bổ sung ${added} căn hộ vào đợt thu` : "Đợt thu đã có đủ các căn hộ"),
            );
        },
        collect: (feeId: string, apartmentId: string, draft: PaymentDraft) =>
            commit(() => billingRepository.collect(feeId, apartmentId, draft), "Đã ghi nhận thanh toán"),
        voidPayment: (feeId: string, paymentId: string, reason: string) =>
            commit(() => billingRepository.voidPayment(feeId, paymentId, reason), "Đã huỷ giao dịch"),
    };
};
