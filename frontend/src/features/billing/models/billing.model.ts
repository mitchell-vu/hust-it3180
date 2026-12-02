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
    /** Kỳ thu dạng `yyyy-mm`. */
    period: string;
    rate: string;
    /** Hạn nộp dạng `yyyy-mm-dd`; với đóng góp là ngày kết thúc đợt. */
    dueDate: string;
    description: string;
}

/** Số phải thu của một căn hộ trong đợt; hộ khẩu và diện tích được chụp lại lúc lập đợt. */
export interface Charge {
    apartmentId: string;
    apartmentCode: string;
    householdCode: string;
    owner: string;
    area: number;
    due: number;
}

export interface Payment {
    id: string;
    apartmentId: string;
    amount: number;
    at: string;
    payer: string;
    note: string;
    /** Giao dịch nhập nhầm được huỷ, không xoá để giữ dấu vết. */
    voided?: { at: string; reason: string };
}

export interface PaymentDraft {
    amount: string;
    payer: string;
    note: string;
}

export interface Fee {
    id: string;
    name: string;
    type: FeeType;
    period: string;
    rate: number;
    dueDate: string;
    description: string;
    charges: Charge[];
    payments: Payment[];
}

export const EMPTY_FEE: FeeDraft = { name: "", type: "service", period: "", rate: "", dueDate: "", description: "" };

const currency = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
export const formatMoney = (amount: number) => currency.format(amount);
export const formatPeriod = (period: string) => period.split("-").reverse().join("/");
export const formatDate = (date: string) => (/^\d{4}-\d{2}-\d{2}$/.test(date) ? date.split("-").reverse().join("/") : date);

/** Ngày hôm nay theo giờ Việt Nam, dạng `yyyy-mm-dd`. */
export const todayIso = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());

const isCalendarDate = (value: string) => {
    const date = new Date(value);
    return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const computeDue = (type: FeeType, rate: number, area: number, code: string) => {
    const due = type === "contribution" ? 0 : Math.round(area * rate);
    if (!Number.isSafeInteger(due) || (type !== "contribution" && due <= 0)) throw new AppError("Số tiền của căn hộ " + code + " không hợp lệ.");
    return due;
};

/** Lập danh sách phải thu cho mọi căn hộ (kể cả căn chưa có hộ khẩu: chủ sở hữu vẫn phải đóng phí theo m²). */
export const createCharges = (type: FeeType, rate: number, data: ResidenceSnapshot, skip: ReadonlySet<string> = new Set()): Charge[] =>
    data.apartments
        .filter((apartment) => !skip.has(apartment.id))
        .map((apartment) => {
            const area = Number(apartment.area);
            const household = data.households.find((item) => item.apartmentId === apartment.id);
            return {
                apartmentId: apartment.id,
                apartmentCode: apartment.code,
                householdCode: household?.code ?? "",
                owner: apartment.owner,
                area,
                due: computeDue(type, rate, area, apartment.code),
            };
        });

/** Tính lại số phải thu khi sửa đơn giá / loại của đợt chưa phát sinh thanh toán. */
export const recalculateCharges = (charges: Charge[], type: FeeType, rate: number) =>
    charges.map((charge) => ({ ...charge, due: computeDue(type, rate, charge.area, charge.apartmentCode) }));

export const validateFee = (draft: FeeDraft, fees: Fee[], id?: string) => {
    const name = draft.name.trim();
    const description = draft.description.trim();
    const { type, period, dueDate } = draft;
    const rate = Number(draft.rate);
    const errors: Partial<Record<keyof FeeDraft, string>> = {};
    if (!name) errors.name = "Nhập tên khoản thu.";
    else if (name.length > 120) errors.name = "Tên khoản thu tối đa 120 ký tự.";
    if (!Object.hasOwn(FEE_TYPES, type)) errors.type = "Chọn loại khoản thu.";
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) errors.period = "Chọn tháng và năm của kỳ thu.";
    if (!/^\d+$/.test(draft.rate) || !Number.isSafeInteger(rate) || rate <= 0) errors.rate = "Nhập số tiền nguyên dương.";
    else if (type === "service" && (rate < 2500 || rate > 16500)) errors.rate = "Nhập đơn giá từ 2.500 đến 16.500 đ/m².";
    else if (type === "management" && rate < 7000) errors.rate = "Nhập đơn giá từ 7.000 đ/m².";
    if (!isCalendarDate(dueDate)) errors.dueDate = type === "contribution" ? "Chọn ngày kết thúc đợt." : "Chọn hạn nộp.";
    else if (!errors.period && dueDate < period + "-01") errors.dueDate = "Hạn nộp phải từ ngày đầu kỳ thu trở đi.";
    if (description.length > 500) errors.description = "Mô tả tối đa 500 ký tự.";
    if (!errors.period && type !== "contribution" && fees.some((fee) => fee.id !== id && fee.type === type && fee.period === period)) {
        errors.period = "Loại phí này đã có đợt thu trong kỳ.";
    }
    if (Object.keys(errors).length) throw new ValidationError(errors);
    return { name, type, period, rate, dueDate, description };
};

export const activePayments = (fee: Fee) => fee.payments.filter((payment) => !payment.voided);

export const isOverdue = (fee: Fee, completed: boolean, today = todayIso()) => fee.type !== "contribution" && !completed && today > fee.dueDate;

export const getFeeRows = (fee: Fee, today = todayIso()) => {
    const paidByApartment = new Map<string, number>();
    for (const payment of activePayments(fee)) {
        paidByApartment.set(payment.apartmentId, (paidByApartment.get(payment.apartmentId) ?? 0) + payment.amount);
    }
    return fee.charges.map((charge) => {
        const paid = paidByApartment.get(charge.apartmentId) ?? 0;
        const completed = fee.type === "contribution" ? paid > 0 : paid >= charge.due;
        return { ...charge, paid, remaining: Math.max(0, charge.due - paid), completed, overdue: isOverdue(fee, completed, today) };
    });
};
export type FeeRow = ReturnType<typeof getFeeRows>[number];

export type StatusColor = "success" | "warning" | "error" | "gray";

export const getRowStatus = (fee: Pick<Fee, "type">, row: Pick<FeeRow, "completed" | "paid" | "overdue">): { label: string; color: StatusColor } => {
    if (fee.type === "contribution") return row.completed ? { label: "Đã đóng góp", color: "success" } : { label: "Chưa đóng góp", color: "gray" };
    if (row.completed) return { label: "Đã nộp đủ", color: "success" };
    if (row.overdue) return { label: row.paid > 0 ? "Quá hạn · nộp thiếu" : "Quá hạn", color: "error" };
    return row.paid > 0 ? { label: "Nộp một phần", color: "warning" } : { label: "Chưa nộp", color: "gray" };
};

export const summarizeFee = (fee: Fee, today = todayIso()) =>
    getFeeRows(fee, today).reduce(
        (total, row) => ({
            due: total.due + row.due,
            paid: total.paid + row.paid,
            remaining: total.remaining + row.remaining,
            completed: total.completed + Number(row.completed),
            overdue: total.overdue + Number(row.overdue),
            count: total.count + 1,
        }),
        { due: 0, paid: 0, remaining: 0, completed: 0, overdue: 0, count: 0 },
    );

export const validatePayment = (fee: Fee, apartmentId: string, draft: PaymentDraft) => {
    const row = getFeeRows(fee).find((item) => item.apartmentId === apartmentId);
    if (!row) throw new AppError("Căn hộ không thuộc đợt thu.");
    const input = draft.amount.trim();
    const payer = draft.payer.trim();
    const note = draft.note.trim();
    const amount = Number(input);
    const errors: Partial<Record<keyof PaymentDraft, string>> = {};
    if (!/^\d+$/.test(input) || !Number.isSafeInteger(amount) || amount <= 0) errors.amount = "Nhập số tiền nguyên dương.";
    else if (fee.type !== "contribution" && amount > row.remaining) errors.amount = "Số tiền vượt quá khoản còn phải thu.";
    else if (!Number.isSafeInteger(row.paid + amount) || !Number.isSafeInteger(summarizeFee(fee).paid + amount))
        errors.amount = "Số tiền vượt giới hạn cho phép.";
    if (!payer) errors.payer = "Nhập tên người nộp.";
    else if (payer.length > 80) errors.payer = "Tên người nộp tối đa 80 ký tự.";
    if (note.length > 200) errors.note = "Ghi chú tối đa 200 ký tự.";
    if (Object.keys(errors).length) throw new ValidationError(errors);
    return { amount, payer, note };
};

export const validateVoidReason = (input: string) => {
    const reason = input.trim();
    if (!reason) throw new ValidationError({ reason: "Nhập lý do huỷ giao dịch." });
    if (reason.length > 200) throw new ValidationError({ reason: "Lý do tối đa 200 ký tự." });
    return reason;
};
