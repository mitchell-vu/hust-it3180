import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ValidationError, getErrorMessage } from "@/core/errors";
import { toast } from "@/core/toast";
import { billingRepository } from "../billing.container";
import { billingKeys } from "../billing.queries";
import { COMMON_BANKS, EMPTY_PAYMENT_SETTINGS, type PaymentSettings, type PaymentSettingsDraft, validatePaymentSettings } from "../models/notice.model";

/** Tài khoản nhận tiền in trên phiếu thông báo và mã VietQR (UC-25). Chỉ tải khi mở hộp thoại. */
export const usePaymentSettingsViewModel = () => {
    const queryClient = useQueryClient();
    const [isOpen, setOpen] = useState(false);
    const query = useQuery({
        queryKey: billingKeys.paymentSettings(),
        queryFn: async () => (await billingRepository.getPaymentSettings()) ?? null,
        enabled: isOpen,
    });
    const mutation = useMutation({
        mutationFn: (draft: PaymentSettingsDraft) => billingRepository.savePaymentSettings(validatePaymentSettings(draft)),
        // Phiếu thông báo đang mở cần mã QR mới.
        onSuccess: () => queryClient.invalidateQueries({ queryKey: billingKeys.all }),
    });
    // `undefined` cho tới khi tải xong cấu hình hiện hành để điền vào form.
    const [draft, setDraft] = useState<PaymentSettingsDraft>();
    if (isOpen && !draft && query.data !== undefined) setDraft(query.data ?? EMPTY_PAYMENT_SETTINGS);
    const [errors, setErrors] = useState<Partial<Record<keyof PaymentSettings, string>>>({});

    return {
        isOpen,
        loading: isOpen && !draft,
        loadError: query.isError ? getErrorMessage(query.error) : undefined,
        draft: draft ?? EMPTY_PAYMENT_SETTINGS,
        errors,
        busy: mutation.isPending,
        bankItems: [...COMMON_BANKS.map((bank) => ({ id: bank.bin, label: `${bank.name} (${bank.bin})` })), { id: "other", label: "Ngân hàng khác" }],
        bankChoice: COMMON_BANKS.some((bank) => bank.bin === draft?.bankBin) ? draft!.bankBin : "other",
        chooseBank: (bin: string) => {
            const bank = COMMON_BANKS.find((item) => item.bin === bin);
            setDraft((current) => current && (bank ? { ...current, bankBin: bank.bin, bankName: bank.name } : { ...current, bankBin: "", bankName: "" }));
            setErrors({});
        },
        open: () => {
            setDraft(undefined);
            setErrors({});
            setOpen(true);
        },
        close: () => setOpen(false),
        change: (patch: Partial<PaymentSettingsDraft>) => {
            setDraft((current) => current && { ...current, ...patch });
            setErrors({});
        },
        save: async () => {
            if (!isOpen || !draft || mutation.isPending) return;
            try {
                await mutation.mutateAsync(draft);
                setOpen(false);
                toast.add({ type: "success", title: "Đã lưu tài khoản nhận tiền", description: "Phiếu thông báo sẽ kèm mã VietQR theo tài khoản này." });
            } catch (reason) {
                if (reason instanceof ValidationError) setErrors(reason.fieldErrors);
                else toast.add({ type: "error", title: "Không lưu được", description: getErrorMessage(reason) });
            }
        },
    };
};
