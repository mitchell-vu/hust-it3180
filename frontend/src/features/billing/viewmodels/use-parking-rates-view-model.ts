import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ValidationError, getErrorMessage } from "@/core/errors";
import { toast } from "@/core/toast";
import { billingRepository } from "../billing.container";
import { billingKeys } from "../billing.queries";
import { DEFAULT_PARKING_RATES, type ParkingRates, type ParkingRatesDraft, validateParkingRates } from "../models/billing.model";

const toDraft = (rates: ParkingRates): ParkingRatesDraft => ({ motorbike: String(rates.motorbike), car: String(rates.car) });

/** Đơn giá gửi xe (UC-V06): áp dụng cho các đợt phí gửi xe lập sau khi lưu; đợt cũ giữ đơn giá lúc lập. */
export const useParkingRatesViewModel = () => {
    const queryClient = useQueryClient();
    const ratesQuery = useQuery({ queryKey: billingKeys.parkingRates(), queryFn: () => billingRepository.getParkingRates() });
    const rates = ratesQuery.data ?? DEFAULT_PARKING_RATES;
    const mutation = useMutation({
        mutationFn: (draft: ParkingRatesDraft) => billingRepository.saveParkingRates(validateParkingRates(draft)),
        onSuccess: (saved) => queryClient.setQueryData(billingKeys.parkingRates(), saved),
    });
    const [draft, setDraft] = useState(toDraft(DEFAULT_PARKING_RATES));
    const [errors, setErrors] = useState<Partial<Record<keyof ParkingRates, string>>>({});
    const [isOpen, setOpen] = useState(false);

    return {
        rates,
        draft,
        errors,
        isOpen,
        busy: mutation.isPending,
        open: () => {
            setDraft(toDraft(rates));
            setErrors({});
            setOpen(true);
        },
        close: () => setOpen(false),
        change: (patch: Partial<ParkingRatesDraft>) => {
            setDraft((current) => ({ ...current, ...patch }));
            setErrors({});
        },
        save: async () => {
            if (!isOpen || mutation.isPending) return;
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
