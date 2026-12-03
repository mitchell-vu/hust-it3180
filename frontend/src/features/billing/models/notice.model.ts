import { ValidationError } from "@/core/errors";
import type { FeeType } from "./billing.model";

/* ------------------------------ Tài khoản nhận tiền (VietQR, UC-25) ------------------------------ */

export interface PaymentSettings {
    /** Mã BIN 6 số của ngân hàng theo NAPAS. */
    bankBin: string;
    bankName: string;
    accountNo: string;
    accountName: string;
}
export type PaymentSettingsDraft = PaymentSettings;
export const EMPTY_PAYMENT_SETTINGS: PaymentSettingsDraft = { bankBin: "", bankName: "", accountNo: "", accountName: "" };

/** Một số ngân hàng phổ biến để chọn nhanh mã BIN. */
export const COMMON_BANKS = [
    { bin: "970436", name: "Vietcombank" },
    { bin: "970415", name: "VietinBank" },
    { bin: "970418", name: "BIDV" },
    { bin: "970405", name: "Agribank" },
    { bin: "970407", name: "Techcombank" },
    { bin: "970422", name: "MB Bank" },
    { bin: "970416", name: "ACB" },
    { bin: "970432", name: "VPBank" },
    { bin: "970423", name: "TPBank" },
] as const;

export const validatePaymentSettings = (draft: PaymentSettingsDraft): PaymentSettings => {
    const value = {
        bankBin: draft.bankBin.trim(),
        bankName: draft.bankName.trim(),
        accountNo: draft.accountNo.trim(),
        accountName: draft.accountName.trim().toUpperCase(),
    };
    const errors: Partial<Record<keyof PaymentSettings, string>> = {};
    if (!/^\d{6}$/.test(value.bankBin)) errors.bankBin = "Mã BIN gồm 6 chữ số (ví dụ 970436).";
    if (!value.bankName) errors.bankName = "Nhập tên ngân hàng.";
    if (!/^[0-9A-Za-z]{4,19}$/.test(value.accountNo)) errors.accountNo = "Số tài khoản gồm 4–19 chữ số hoặc chữ cái.";
    if (!value.accountName) errors.accountName = "Nhập tên chủ tài khoản.";
    if (Object.keys(errors).length) throw new ValidationError(errors);
    return value;
};

/* ------------------------------ Phiếu thông báo, gửi thông báo, nhắc nợ (UC-17, UC-18, UC-24) ------------------------------ */

export type NoticeKind = "notice" | "reminder";
export type NoticeStatus = "sent" | "failed" | "skipped";
export const NOTICE_STATUSES: Record<NoticeStatus, string> = { sent: "Đã gửi", failed: "Gửi lỗi", skipped: "Chưa có email" };

export interface NoticeItem {
    chargeId: string;
    apartmentId: string;
    apartmentCode: string;
    householdCode: string;
    owner: string;
    /** Chủ hộ nhận thông báo. */
    headName: string;
    email: string;
    due: number;
    paid: number;
    remaining: number;
    overdue: boolean;
    transferContent: string;
    /** Mã VietQR; không có khi chưa cấu hình tài khoản nhận hoặc đã nộp đủ. */
    qr?: { payload: string; svg: string };
    history: { notices: number; reminders: number; lastSentAt?: string; lastStatus?: NoticeStatus };
}

export interface FeeNotices {
    fee: { id: string; name: string; type: FeeType; period: string; dueDate: string };
    bank?: PaymentSettings;
    items: NoticeItem[];
}

export interface SendResult {
    sent: number;
    skipped: number;
    failed: number;
    items: { apartmentCode: string; status: NoticeStatus; email: string; error: string }[];
}

export const describeSendResult = (kind: NoticeKind, result: SendResult) =>
    [
        `Đã gửi ${result.sent} ${kind === "reminder" ? "email nhắc nợ" : "email thông báo"}`,
        result.skipped && `${result.skipped} căn chưa có email chủ hộ`,
        result.failed && `${result.failed} căn gửi lỗi`,
    ]
        .filter(Boolean)
        .join(", ");

/** Ảnh SVG của mã QR để đặt vào `<img src>` (SVG do backend sinh, không chèn thẳng vào DOM). */
export const qrImageSrc = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/* ------------------------------ Thanh toán trực tuyến (UC-26) ------------------------------ */

export type OnlinePaymentStatus = "matched" | "unmatched" | "ignored";
export const ONLINE_PAYMENT_STATUSES: Record<OnlinePaymentStatus, string> = {
    matched: "Đã ghi nhận",
    unmatched: "Chờ xử lý",
    ignored: "Đã bỏ qua",
};

export interface OnlinePayment {
    id: string;
    externalId: string;
    amount: number;
    content: string;
    paidAt: string;
    receivedAt: string;
    status: OnlinePaymentStatus;
    note: string;
    reference: string;
    payment?: { id: string; receiptNo: number; feeId: string; feeName: string; period: string; apartmentCode: string };
}
