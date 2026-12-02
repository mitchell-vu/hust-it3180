import { AppError, ValidationError } from "@/core/errors";

export const FEE_TYPES = {
    service: "Phí dịch vụ",
    management: "Phí quản lý",
    contribution: "Đóng góp tự nguyện",
    parking: "Phí gửi xe",
} as const;
export type FeeType = keyof typeof FEE_TYPES;

/** Loại khoản thu không nhập đơn giá trong đợt (phí gửi xe dùng đơn giá gửi xe cấu hình). */
export const hasNoRate = (type: FeeType) => type === "parking";

/** Đơn giá gửi xe theo tháng (đ/xe). Cấu hình được; mỗi đợt lưu lại đơn giá tại lúc lập. */
export interface ParkingRates {
    motorbike: number;
    car: number;
}
export const DEFAULT_PARKING_RATES: ParkingRates = { motorbike: 70000, car: 1200000 };
export type ParkingRatesDraft = Record<keyof ParkingRates, string>;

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

/** Thông tin chung của một đợt thu. */
export interface FeeBase {
    id: string;
    name: string;
    type: FeeType;
    /** Kỳ thu dạng `yyyy-mm`. */
    period: string;
    rate: number;
    /** Chỉ phí gửi xe: đơn giá lúc lập đợt. */
    parkingRates?: ParkingRates;
    dueDate: string;
    description: string;
}

/** Tổng hợp số tiền / số căn, backend tính sẵn. */
export interface FeeTotals {
    due: number;
    paid: number;
    remaining: number;
    /** Số căn đã nộp đủ (phí bắt buộc) / đã đóng góp. */
    completed: number;
    overdue: number;
    count: number;
}

/** Một dòng trong danh sách đợt thu. */
export interface FeeSummary extends FeeBase, FeeTotals {
    chargeCount: number;
    /** Kể cả giao dịch đã huỷ: > 0 thì khoá đơn giá / loại / kỳ và không xoá được. */
    paymentCount: number;
}

/** Số phải thu / đã thu của một căn trong đợt; hộ khẩu và diện tích được chụp lại lúc lập đợt. */
export interface FeeRow {
    apartmentId: string;
    apartmentCode: string;
    householdCode: string;
    owner: string;
    area: number;
    due: number;
    /** Chỉ phí gửi xe: số xe tính phí của căn trong kỳ. */
    vehicles?: { motorbike: number; car: number };
    paid: number;
    remaining: number;
    completed: boolean;
    overdue: boolean;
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

/** Chi tiết một đợt: số liệu từng căn và các giao dịch. */
export interface Fee extends FeeSummary {
    rows: FeeRow[];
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

/** Kiểm tra sớm ở client; backend kiểm tra lại (kể cả trùng kỳ khi hai người lập cùng lúc). */
export const validateFee = (draft: FeeDraft, fees: Pick<FeeBase, "id" | "type" | "period">[], id?: string) => {
    const name = draft.name.trim();
    const description = draft.description.trim();
    const { type, period, dueDate } = draft;
    const rate = Number(draft.rate);
    const errors: Partial<Record<keyof FeeDraft, string>> = {};
    if (!name) errors.name = "Nhập tên khoản thu.";
    else if (name.length > 120) errors.name = "Tên khoản thu tối đa 120 ký tự.";
    if (!Object.hasOwn(FEE_TYPES, type)) errors.type = "Chọn loại khoản thu.";
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) errors.period = "Chọn tháng và năm của kỳ thu.";
    if (Object.hasOwn(FEE_TYPES, type) && hasNoRate(type)) {
        // Phí gửi xe tính theo đơn giá gửi xe cấu hình, không nhập đơn giá trong đợt.
    } else if (!/^\d+$/.test(draft.rate) || !Number.isSafeInteger(rate) || rate <= 0) errors.rate = "Nhập số tiền nguyên dương.";
    else if (type === "service" && (rate < 2500 || rate > 16500)) errors.rate = "Nhập đơn giá từ 2.500 đến 16.500 đ/m².";
    else if (type === "management" && rate < 7000) errors.rate = "Nhập đơn giá từ 7.000 đ/m².";
    if (!isCalendarDate(dueDate)) errors.dueDate = type === "contribution" ? "Chọn ngày kết thúc đợt." : "Chọn hạn nộp.";
    else if (!errors.period && dueDate < period + "-01") errors.dueDate = "Hạn nộp phải từ ngày đầu kỳ thu trở đi.";
    if (description.length > 500) errors.description = "Mô tả tối đa 500 ký tự.";
    if (!errors.period && type !== "contribution" && fees.some((fee) => fee.id !== id && fee.type === type && fee.period === period)) {
        errors.period = "Loại phí này đã có đợt thu trong kỳ.";
    }
    if (Object.keys(errors).length) throw new ValidationError(errors);
    return { name, type, period, rate: hasNoRate(type) ? 0 : rate, dueDate, description };
};

export type StatusColor = "success" | "warning" | "error" | "gray";

export const getRowStatus = (fee: Pick<FeeBase, "type">, row: Pick<FeeRow, "completed" | "paid" | "overdue">): { label: string; color: StatusColor } => {
    if (fee.type === "contribution") return row.completed ? { label: "Đã đóng góp", color: "success" } : { label: "Chưa đóng góp", color: "gray" };
    if (row.completed) return { label: "Đã nộp đủ", color: "success" };
    if (row.overdue) return { label: row.paid > 0 ? "Quá hạn · nộp thiếu" : "Quá hạn", color: "error" };
    return row.paid > 0 ? { label: "Nộp một phần", color: "warning" } : { label: "Chưa nộp", color: "gray" };
};

export const validatePayment = (fee: Fee, apartmentId: string, draft: PaymentDraft) => {
    const row = fee.rows.find((item) => item.apartmentId === apartmentId);
    if (!row) throw new AppError("Căn hộ không thuộc đợt thu.");
    const input = draft.amount.trim();
    const payer = draft.payer.trim();
    const note = draft.note.trim();
    const amount = Number(input);
    const errors: Partial<Record<keyof PaymentDraft, string>> = {};
    if (!/^\d+$/.test(input) || !Number.isSafeInteger(amount) || amount <= 0) errors.amount = "Nhập số tiền nguyên dương.";
    else if (fee.type !== "contribution" && amount > row.remaining) errors.amount = "Số tiền vượt quá khoản còn phải thu.";
    else if (amount > 2_000_000_000) errors.amount = "Số tiền vượt giới hạn cho phép.";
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

export const describeVehicles = (vehicles?: FeeRow["vehicles"]) =>
    vehicles ? [vehicles.motorbike && `${vehicles.motorbike} xe máy`, vehicles.car && `${vehicles.car} ô tô`].filter(Boolean).join(" · ") : "";

export const validateParkingRates = (draft: ParkingRatesDraft): ParkingRates => {
    const errors: Partial<Record<keyof ParkingRates, string>> = {};
    const values = { motorbike: Number(draft.motorbike.trim()), car: Number(draft.car.trim()) };
    for (const key of ["motorbike", "car"] as const) {
        if (!/^\d+$/.test(draft[key].trim()) || !Number.isSafeInteger(values[key]) || values[key] <= 0) errors[key] = "Nhập số tiền nguyên dương.";
    }
    if (Object.keys(errors).length) throw new ValidationError(errors);
    return values;
};
