import { useState } from "react";
import { type Fee, type Payment, getFeeRows } from "../models/billing.model";
import { useBillingViewModel } from "./use-billing-view-model";

type LedgerRow = ReturnType<typeof getFeeRows>[number];

export const useFeeLedgerViewModel = () => {
    const billing = useBillingViewModel();
    const [feeId, setFeeId] = useState("");
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("all");
    const [payment, setPayment] = useState<{ fee: Fee; row: LedgerRow; entries: Payment[] }>();
    const [amount, setAmount] = useState("");
    const [isOpen, setOpen] = useState(false);

    const fee = billing.fees.find((item) => item.id === feeId) ?? billing.fees[0];
    const query = search.trim().toLocaleLowerCase("vi");
    const rows = fee
        ? getFeeRows(fee).filter((row) => {
              const matches = [row.householdCode, row.apartmentCode].some((value) => value.toLocaleLowerCase("vi").includes(query));
              return matches && (status === "all" || row.completed === (status === "completed"));
          })
        : [];

    return {
        ...billing,
        fee,
        setFeeId,
        rows,
        search,
        setSearch,
        status,
        setStatus,
        clearFilters: () => {
            setSearch("");
            setStatus("all");
        },
        payment,
        isOpen,
        amount,
        setAmount: (value: string) => {
            setAmount(value);
            billing.clearErrors();
        },
        openPayment: (row: LedgerRow) => {
            if (!fee) return;
            setPayment({ fee, row, entries: fee.payments.filter((entry) => entry.householdId === row.householdId) });
            setAmount(fee.type === "contribution" ? String(fee.rate) : String(row.remaining));
            billing.clearErrors();
            setOpen(true);
        },
        close: () => setOpen(false),
        submit: async () => {
            if (isOpen && payment && (await billing.collect(payment.fee.id, payment.row.householdId, amount))) setOpen(false);
        },
    };
};
