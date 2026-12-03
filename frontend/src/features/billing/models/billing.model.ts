import { AppError, ValidationError } from "@/core/errors";

export const FEE_TYPES = {
    service: "Phí dịch vụ",
    management: "Phí quản lý",
    contribution: "Đóng góp tự nguyện",
    parking: "Phí gửi xe",
    electricity: "Tiền điện (thu hộ)",
    water: "Tiền nước (thu hộ)",
    internet: "Internet (thu hộ)",
} as const;
export type FeeType = keyof typeof FEE_TYPES;

/** Khoản thu hộ: số tiền từng căn nhập theo thông báo của nhà cung cấp, không tính trong hệ thống. */
export const UTILITY_TYPES: readonly FeeType[] = ["electricity", "water", "internet"];
export const isUtility = (type: FeeType) => UTILITY_TYPES.includes(type);

/** Loại khoản thu không nhập đơn giá trong đợt (gửi xe: đơn giá cấu hình; thu hộ: số tiền từng căn). */
export const hasNoRate = (type: FeeType) => type === "parking" || isUtility(type);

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

export type PaymentSource = "manual" | "online";
export const PAYMENT_SOURCES: Record<PaymentSource, string> = { manual: "Tại quầy", online: "Trực tuyến" };

export interface Payment {
    id: string;
    /** Số biên lai, tăng dần theo thứ tự ghi nhận. */
    receiptNo: number;
    /** manual: kế toán ghi nhận; online: tự ghi từ thanh toán trực tuyến. */
    source: PaymentSource;
    apartmentId: string;
    amount: number;
    at: string;
    payer: string;
    note: string;
    /** Giao dịch nhập nhầm được huỷ, không xoá để giữ dấu vết. */
    voided?: { at: string; reason: string };
}

/** Biên lai của một lần nộp (dữ liệu chụp lại lúc lập đợt thu). */
export interface Receipt extends Payment {
    amountInWords: string;
    fee: FeeBase;
    apartmentCode: string;
    householdCode: string;
    owner: string;
    collectedBy: string;
    voidedBy: string;
}

/** Số biên lai hiển thị, ví dụ 42 → "BL-000042". */
export const formatReceiptNo = (receiptNo: number) => "BL-" + String(receiptNo).padStart(6, "0");

export interface PaymentDraft {
    amount: string;
    payer: string;
    note: string;
}

/** Chi tiết một đợt: số liệu từng căn và các giao dịch. */
/** Điều kiện tải một trang danh sách đợt thu (tìm theo tên ở backend, mới nhất trước). */
export interface FeeListQuery {
    search?: string;
    page: number;
    pageSize: number;
}

export interface FeePage {
    items: FeeSummary[];
    total: number;
    totalPages: number;
}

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
/** Kiểm tra trên chính form; trùng loại phí trong cùng kỳ do backend kiểm tra (trả lỗi ở trường `period`). */
export const validateFee = (draft: FeeDraft) => {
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
        // Phí gửi xe dùng đơn giá cấu hình; thu hộ nhập số tiền từng căn. Không nhập đơn giá trong đợt.
    } else if (!/^\d+$/.test(draft.rate) || !Number.isSafeInteger(rate) || rate <= 0) errors.rate = "Nhập số tiền nguyên dương.";
    else if (type === "service" && (rate < 2500 || rate > 16500)) errors.rate = "Nhập đơn giá từ 2.500 đến 16.500 đ/m².";
    else if (type === "management" && rate < 7000) errors.rate = "Nhập đơn giá từ 7.000 đ/m².";
    if (!isCalendarDate(dueDate)) errors.dueDate = type === "contribution" ? "Chọn ngày kết thúc đợt." : "Chọn hạn nộp.";
    else if (!errors.period && dueDate < period + "-01") errors.dueDate = "Hạn nộp phải từ ngày đầu kỳ thu trở đi.";
    if (description.length > 500) errors.description = "Mô tả tối đa 500 ký tự.";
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

/* ------------------------------ Thu hộ: nhập số tiền từng căn ------------------------------ */

/** Căn hộ để nhập số tiền thu hộ. */
export interface UtilityApartment {
    id: string;
    code: string;
    owner: string;
}

/** Số tiền nhập tay / từ file: cho phép dấu chấm, phẩy, khoảng trắng phân cách hàng nghìn. */
export const parseAmount = (input: string) => {
    const digits = input.trim().replace(/[\s.,]/g, "");
    if (!/^\d+$/.test(digits)) return undefined;
    const amount = Number(digits);
    return Number.isSafeInteger(amount) && amount > 0 ? amount : undefined;
};

/**
 * UC-V08 / UC-V09: đổi bảng số tiền (theo id căn hộ) thành danh sách gửi backend. Ô để trống = căn không phát sinh.
 * Kiểm tra sớm định dạng số tiền (lỗi theo id căn hộ); quy tắc "căn đã nộp không sửa / bỏ được" do backend kiểm tra.
 */
export const toUtilityAmounts = (amounts: Record<string, string>) => {
    const errors: Record<string, string> = {};
    const rows: { apartmentId: string; amount: number }[] = [];
    for (const [apartmentId, input] of Object.entries(amounts)) {
        if (!input.trim()) continue;
        const amount = parseAmount(input);
        if (amount === undefined) errors[apartmentId] = "Nhập số tiền nguyên dương.";
        else rows.push({ apartmentId, amount });
    }
    if (Object.keys(errors).length) throw new ValidationError(errors);
    if (!rows.length) throw new AppError("Nhập số tiền cho ít nhất một căn hộ.");
    return rows;
};

export interface UtilityImport {
    /** Số tiền theo id căn hộ, dùng để điền vào bảng nhập. */
    amounts: Record<string, string>;
    /** Lỗi theo dòng của file (dòng bị bỏ qua). */
    errors: string[];
    imported: number;
}

/**
 * Đọc file CSV thông báo của nhà cung cấp: mỗi dòng "mã căn, số tiền" (dấu phẩy, chấm phẩy hoặc tab).
 * Dòng tiêu đề (không có số tiền hợp lệ ở dòng đầu) được bỏ qua.
 */
export const parseUtilityCsv = (text: string, apartments: UtilityApartment[]): UtilityImport => {
    const byCode = new Map(apartments.map((apartment) => [apartment.code.toLowerCase(), apartment]));
    const amounts: Record<string, string> = {};
    const errors: string[] = [];
    const seen = new Set<string>();
    const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
    lines.forEach((raw, index) => {
        const line = raw.trim();
        if (!line) return;
        const [code = "", amountText = ""] = line.split(/[;\t]|,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map((cell) => cell.trim().replace(/^"|"$/g, ""));
        const lineNo = index + 1;
        const amount = parseAmount(amountText);
        if (index === 0 && amount === undefined) return; // tiêu đề
        const apartment = byCode.get(code.toLowerCase());
        if (!apartment) return void errors.push(`Dòng ${lineNo}: không có căn hộ "${code}".`);
        if (amount === undefined) return void errors.push(`Dòng ${lineNo}: số tiền "${amountText}" không hợp lệ.`);
        if (seen.has(apartment.id)) return void errors.push(`Dòng ${lineNo}: căn ${apartment.code} bị lặp.`);
        seen.add(apartment.id);
        amounts[apartment.id] = String(amount);
    });
    return { amounts, errors, imported: seen.size };
};
