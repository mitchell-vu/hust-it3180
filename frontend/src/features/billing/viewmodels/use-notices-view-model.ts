import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getErrorMessage } from "@/core/errors";
import { toast } from "@/core/toast";
import { usePagination } from "@/core/use-pagination";
import { billingRepository } from "../billing.container";
import { billingKeys } from "../billing.queries";
import { type NoticeItem, type NoticeKind, describeSendResult } from "../models/notice.model";
import { useFeePicker } from "./use-fee-picker";

export type NoticeFilter = "unpaid" | "overdue" | "all";
export const NOTICE_FILTERS: { id: NoticeFilter; label: string }[] = [
    { id: "unpaid", label: "Còn phải nộp" },
    { id: "overdue", label: "Đã quá hạn" },
    { id: "all", label: "Tất cả căn" },
];

/** Việc gửi đang chờ xác nhận: cả đợt (`item` trống) hoặc một căn. */
interface SendTarget {
    kind: NoticeKind;
    item?: NoticeItem;
}

/** Phiếu thông báo thu phí (UC-18) kèm VietQR (UC-25), gửi thông báo (UC-17) và nhắc nợ quá hạn (UC-24) theo từng đợt thu. */
export const useNoticesViewModel = () => {
    const queryClient = useQueryClient();
    const picker = useFeePicker();
    const [filter, setFilter] = useState<NoticeFilter>("unpaid");
    const [search, setSearch] = useState("");
    const [preview, setPreview] = useState<NoticeItem>();
    const [printing, setPrinting] = useState<NoticeItem[]>();
    const [sending, setSending] = useState<SendTarget>();

    const unpaidOnly = filter !== "all";
    const query = useQuery({
        queryKey: billingKeys.notices(picker.feeId, unpaidOnly),
        queryFn: () => billingRepository.notices(picker.feeId, { unpaidOnly }),
        enabled: !!picker.feeId,
        placeholderData: keepPreviousData,
    });
    const data = query.data?.fee.id === picker.feeId ? query.data : undefined;
    const all = data?.items ?? [];
    const term = search.trim().toLocaleLowerCase("vi");
    const items = all.filter(
        (item) =>
            (filter !== "overdue" || item.overdue) &&
            [item.apartmentCode, item.householdCode, item.headName, item.owner].some((value) => value.toLocaleLowerCase("vi").includes(term)),
    );
    const page = usePagination(items);

    const mutation = useMutation({
        mutationFn: ({ kind, item }: SendTarget) => billingRepository.sendNotices(picker.feeId, kind, item && [item.apartmentId]),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: billingKeys.all }),
    });

    // In: gắn các phiếu vào trang rồi mở hộp thoại in của trình duyệt; in xong thì gỡ ra.
    useEffect(() => {
        if (!printing) return;
        const frame = requestAnimationFrame(() => {
            window.print();
            setPrinting(undefined);
        });
        return () => cancelAnimationFrame(frame);
    }, [printing]);

    return {
        ...picker,
        loading: picker.feesLoading || (!!picker.feeId && !data && query.isPending),
        error: picker.feesError ?? (query.isError && !data ? getErrorMessage(query.error) : undefined),
        retry: () => {
            picker.retryFees();
            void query.refetch();
        },
        notices: data,
        bank: data?.bank,
        filter,
        setFilter: (value: string) => setFilter(value as NoticeFilter),
        search,
        setSearch,
        items,
        pageItems: page.items,
        pagination: page.pagination,
        overdueCount: all.filter((item) => item.overdue).length,
        unpaidCount: all.filter((item) => item.remaining > 0).length,
        missingEmail: all.filter((item) => item.remaining > 0 && !item.email).length,
        preview,
        openPreview: setPreview,
        closePreview: () => setPreview(undefined),
        printing,
        print: (targets: NoticeItem[]) => targets.length && setPrinting(targets),
        sending,
        startSend: (kind: NoticeKind, item?: NoticeItem) => setSending({ kind, item }),
        cancelSend: () => setSending(undefined),
        busy: mutation.isPending,
        confirmSend: async () => {
            if (!sending || mutation.isPending) return;
            try {
                const result = await mutation.mutateAsync(sending);
                toast.add({ type: result.sent ? "success" : "warning", title: describeSendResult(sending.kind, result) });
                setSending(undefined);
            } catch (reason) {
                toast.add({ type: "error", title: "Không gửi được", description: getErrorMessage(reason) });
            }
        },
    };
};
