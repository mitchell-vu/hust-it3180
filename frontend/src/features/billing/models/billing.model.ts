import { AppError, ValidationError } from "@/core/errors";
import type { ResidenceSnapshot } from "@/features/resident-management";

export const FEE_TYPES = {
    service: "Phí dịch vụ",
    management: "Phí quản lý",
    contribution: "Đóng góp tự nguyện",
} as const;
export type FeeType = keyof typeof FEE_TYPES;

export interface FeeDraft {
    name: string;
    type: FeeType;
    period: string;
    rate: string;
}

export interface Charge {
    householdId: string;
    householdCode: string;
    apartmentCode: string;
    area: number;
    due: number;
}

export interface Payment {
    id: string;
    householdId: string;
    amount: number;
    at: string;
}

export interface Fee {
    id: string;
    name: string;
    type: FeeType;
    period: string;
    rate: number;
    charges: Charge[];
    payments: Payment[];
}

export const EMPTY_FEE: FeeDraft = { name: "", type: "service", period: "", rate: "" };
export const formatMoney = (amount: number) => currency.format(amount);
const currency = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
export const formatPeriod = (period: string) => period.split("-").reverse().join("/");

export const createCharges = (type: FeeType, rate: number, data: ResidenceSnapshot): Charge[] => {
    const apartments = new Map(data.apartments.map((item) => [item.id, item]));
    return data.households.map((household) => {
        const apartment = apartments.get(household.apartmentId);
        if (!apartment) throw new AppError("Có hộ khẩu chưa liên kết với căn hộ.");
        const area = Number(apartment.area);
        const due = type === "contribution" ? 0 : Math.round(area * rate);
        if (!Number.isSafeInteger(due) || (type !== "contribution" && due <= 0)) {
            throw new AppError("Số tiền của căn hộ " + apartment.code + " không hợp lệ.");
        }
        return { householdId: household.id, householdCode: household.code, apartmentCode: apartment.code, area, due };
    });
};

export const validateFee = (draft: FeeDraft, fees: Fee[], id?: string) => {
    const name = draft.name.trim();
    const { type, period } = draft;
    const rate = Number(draft.rate);
    const errors: Partial<Record<keyof FeeDraft, string>> = {};
    if (!name) errors.name = "Nhập tên khoản thu.";
    if (!Object.hasOwn(FEE_TYPES, type)) errors.type = "Chọn loại khoản thu.";
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) errors.period = "Nhập kỳ thu theo định dạng tháng/năm.";
    if (!/^\d+$/.test(draft.rate) || !Number.isSafeInteger(rate) || rate <= 0) errors.rate = "Nhập số tiền nguyên dương.";
    if (type === "service" && (rate < 2500 || rate > 16500)) errors.rate = "Nhập đơn giá từ 2.500 đến 16.500 đ/m².";
    if (type === "management" && rate < 7000) errors.rate = "Nhập đơn giá từ 7.000 đ/m².";
    if (type !== "contribution" && fees.some((fee) => fee.id !== id && fee.type === type && fee.period === period)) {
        errors.period = "Loại phí này đã có đợt thu trong kỳ.";
    }
    if (Object.keys(errors).length) throw new ValidationError(errors);
    return { name, type, period, rate };
};

export const getFeeRows = (fee: Fee) => {
    const paidByHousehold = new Map<string, number>();
    for (const payment of fee.payments) {
        paidByHousehold.set(payment.householdId, (paidByHousehold.get(payment.householdId) ?? 0) + payment.amount);
    }
    return fee.charges.map((charge) => {
        const paid = paidByHousehold.get(charge.householdId) ?? 0;
        return { ...charge, paid, remaining: Math.max(0, charge.due - paid), completed: fee.type === "contribution" ? paid > 0 : paid >= charge.due };
    });
};

export const summarizeFee = (fee: Fee) =>
    getFeeRows(fee).reduce(
        (total, row) => ({
            due: total.due + row.due,
            paid: total.paid + row.paid,
            remaining: total.remaining + row.remaining,
            completed: total.completed + Number(row.completed),
        }),
        { due: 0, paid: 0, remaining: 0, completed: 0 },
    );

export const validatePayment = (fee: Fee, householdId: string, input: string) => {
    const row = getFeeRows(fee).find((item) => item.householdId === householdId);
    if (!row) throw new AppError("Hộ khẩu không thuộc đợt thu.");
    const amount = Number(input);
    if (!/^\d+$/.test(input) || !Number.isSafeInteger(amount) || amount <= 0) {
        throw new ValidationError({ amount: "Nhập số tiền nguyên dương." });
    }
    if (fee.type !== "contribution" && amount > row.remaining) {
        throw new ValidationError({ amount: "Số tiền vượt quá khoản còn phải thu." });
    }
    if (!Number.isSafeInteger(row.paid + amount) || !Number.isSafeInteger(summarizeFee(fee).paid + amount)) {
        throw new ValidationError({ amount: "Số tiền vượt giới hạn cho phép." });
    }
    return amount;
};
