import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getErrorMessage } from "@/core/errors";
import { useDebouncedValue } from "@/core/use-debounced-value";
import { billingRepository } from "../billing.container";
import { billingKeys } from "../billing.queries";
import { type FeeBase, type FeeListQuery, formatPeriod } from "../models/billing.model";

const LATEST_FEES: FeeListQuery = { search: "", page: 1, pageSize: 20 };
const feeLabel = (fee: Pick<FeeBase, "name" | "period">) => `${fee.name} · ${formatPeriod(fee.period)}`;

/** Ô chọn đợt thu: mặc định đợt mới nhất, gõ để tìm theo tên ở backend (giống màn thu phí). */
export const useFeePicker = (initialId = "") => {
    const [feeId, setFeeId] = useState(initialId);
    const [selectedLabel, setSelectedLabel] = useState("");
    // `undefined`: ô chọn đang hiện nhãn của đợt đã chọn (chưa gõ tìm).
    const [feeInput, setFeeInput] = useState<string>();
    const latestQuery = useQuery({ queryKey: billingKeys.fees(LATEST_FEES), queryFn: () => billingRepository.list(LATEST_FEES) });
    const search = useDebouncedValue(feeInput?.trim() ?? "");
    const optionsKey: FeeListQuery = { ...LATEST_FEES, search };
    const optionsQuery = useQuery({
        queryKey: billingKeys.fees(optionsKey),
        queryFn: () => billingRepository.list(optionsKey),
        placeholderData: keepPreviousData,
    });
    const latest = latestQuery.data?.items[0];
    const selectedId = feeId || latest?.id || "";
    const label = feeId ? selectedLabel : latest ? feeLabel(latest) : "";
    const feeOptions = (optionsQuery.data?.items ?? []).map((item) => ({ id: item.id, label: feeLabel(item) }));
    if (selectedId && !feeOptions.some((option) => option.id === selectedId)) feeOptions.unshift({ id: selectedId, label });

    return {
        feesLoading: latestQuery.isPending,
        feesError: latestQuery.isError && !latestQuery.data ? getErrorMessage(latestQuery.error) : undefined,
        retryFees: () => void latestQuery.refetch(),
        hasFees: !!latestQuery.data?.total,
        feeId: selectedId,
        feeInput: feeInput ?? label,
        feeOptions,
        feeOptionsLoading: optionsQuery.isFetching,
        setFeeInput: (value: string) => setFeeInput(value === label ? undefined : value),
        selectFee: (id: string) => {
            setSelectedLabel(feeOptions.find((option) => option.id === id)?.label ?? "");
            setFeeId(id);
            setFeeInput(undefined);
        },
    };
};
