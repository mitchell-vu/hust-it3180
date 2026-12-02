import { useState } from "react";
import { usePagination } from "@/core/use-pagination";
import { EMPTY_FEE, FEE_TYPES, type FeeDraft, type FeeSummary, formatPeriod, todayIso } from "../models/billing.model";
import { useBillingViewModel } from "./use-billing-view-model";

const toDraft = (fee?: FeeSummary): FeeDraft =>
    fee
        ? { name: fee.name, type: fee.type, period: fee.period, rate: String(fee.rate), dueDate: fee.dueDate, description: fee.description }
        : { ...EMPTY_FEE, period: todayIso().slice(0, 7) };

export const useFeesViewModel = () => {
    const billing = useBillingViewModel();
    const [search, setSearch] = useState("");
    const [modal, setModal] = useState<{ type: "edit" | "remove"; fee?: FeeSummary }>();
    const [isOpen, setOpen] = useState(false);
    const [draft, setDraft] = useState(EMPTY_FEE);
    const query = search.trim().toLocaleLowerCase("vi");
    const matches = billing.fees.filter((fee) =>
        [fee.name, FEE_TYPES[fee.type], formatPeriod(fee.period)].some((value) => value.toLocaleLowerCase("vi").includes(query)),
    );
    const page = usePagination(matches);
    const open = (type: "edit" | "remove", fee?: FeeSummary) => {
        setModal({ type, fee });
        setDraft(toDraft(fee));
        billing.clearErrors();
        setOpen(true);
    };

    return {
        ...billing,
        search,
        setSearch,
        matches,
        pageMatches: page.items,
        pagination: page.pagination,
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
        confirmRemove: async () => {
            if (isOpen && modal?.type === "remove" && modal.fee && (await billing.remove(modal.fee.id))) setOpen(false);
        },
    };
};
