import { useQuery } from "@tanstack/react-query";
import { getErrorMessage } from "@/core/errors";
import { billingRepository } from "../billing.container";
import { billingKeys } from "../billing.queries";

/** Lần nộp cần xem biên lai. */
export interface ReceiptTarget {
    feeId: string;
    paymentId: string;
}

/** Biên lai của một lần nộp: tải khi có `target`, in bằng hộp thoại in của trình duyệt. */
export const useReceiptViewModel = (target: ReceiptTarget | undefined) => {
    const query = useQuery({
        queryKey: billingKeys.receipt(target?.paymentId ?? ""),
        queryFn: () => billingRepository.receipt(target!.feeId, target!.paymentId),
        enabled: !!target,
    });

    return {
        receipt: query.data,
        loading: !!target && query.isPending,
        error: query.isError ? getErrorMessage(query.error) : undefined,
        retry: () => void query.refetch(),
        print: () => window.print(),
    };
};
