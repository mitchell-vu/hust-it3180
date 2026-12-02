import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ValidationError, getErrorMessage } from "@/core/errors";
import { toast } from "@/core/toast";
import { billingRepository } from "../billing.container";
import { billingKeys } from "../billing.queries";
import { DEFAULT_PARKING_RATES, type ParkingRates, type ParkingRatesDraft, validateParkingRates } from "../models/billing.model";

const toDraft = (rates: ParkingRates): ParkingRatesDraft => ({ motorbike: String(rates.motorbike), car: String(rates.car) });

const EMPTY_DRAFT: ParkingRatesDraft = { motorbike: "", car: "" };

/**
 * Đơn giá gửi xe (UC-V06): áp dụng cho các đợt phí gửi xe lập sau khi lưu; đợt cũ giữ đơn giá lúc lập.
 * Chỉ tải khi mở hộp thoại đơn giá, hoặc khi màn hình cần hiện đơn giá (`needed`, ví dụ đang lập đợt phí gửi xe).
 */
export const useParkingRatesViewModel = (needed = false) => {
    const queryClient = useQueryClient();
    const [isOpen, setOpen] = useState(false);
    const ratesQuery = useQuery({
        queryKey: billingKeys.parkingRates(),
        queryFn: () => billingRepository.getParkingRates(),
        enabled: isOpen || needed,
    });
    const rates = ratesQuery.data ?? DEFAULT_PARKING_RATES;
    const mutation = useMutation({
        mutationFn: (draft: ParkingRatesDraft) => billingRepository.saveParkingRates(validateParkingRates(draft)),
        onSuccess: (saved) => queryClient.setQueryData(billingKeys.parkingRates(), saved),
    });
    // `undefined` cho tới khi có đơn giá hiện hành để điền vào form (mẫu "adjusting state while rendering").
    const [draft, setDraft] = useState<ParkingRatesDraft>();
    if (isOpen && !draft && ratesQuery.data) setDraft(toDraft(ratesQuery.data));
    const [errors, setErrors] = useState<Partial<Record<keyof ParkingRates, string>>>({});

    return {
        rates,
        draft: draft ?? EMPTY_DRAFT,
        loading: isOpen && !draft,
        loadError: ratesQuery.isError && !ratesQuery.data ? getErrorMessage(ratesQuery.error) : undefined,
        errors,
        isOpen,
        busy: mutation.isPending,
        open: () => {
            setDraft(undefined);
            setErrors({});
            setOpen(true);
        },
        close: () => setOpen(false),
        change: (patch: Partial<ParkingRatesDraft>) => {
            setDraft((current) => current && { ...current, ...patch });
            setErrors({});
        },
        save: async () => {
            if (!isOpen || !draft || mutation.isPending) return;
            try {
                await mutation.mutateAsync(draft);
                setOpen(false);
                toast.add({ type: "success", title: "Đã lưu đơn giá gửi xe", description: "Áp dụng cho các đợt phí gửi xe lập từ bây giờ." });
            } catch (reason) {
                if (reason instanceof ValidationError) setErrors(reason.fieldErrors);
                else toast.add({ type: "error", title: "Không lưu được", description: getErrorMessage(reason) });
            }
        },
    };
};
