const dateFormatter = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });

/** "2025-09-01T08:00:00Z" → "01/09/2025" */
export const formatDate = (iso: string) => dateFormatter.format(new Date(iso));

/** Chữ viết tắt cho avatar: "Trần Thị Thu" → "TT" (chữ đầu của họ và tên). */
export const getInitials = (name: string) => {
    const words = name.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return "?";
    const first = words[0][0];
    const last = words.length > 1 ? words[words.length - 1][0] : "";
    return (first + last).toUpperCase();
};

/** Tách số điện thoại cho dễ đọc: "0988000001" → "0988 000 001", "02438261234" → "0243 826 1234". Số lạ giữ nguyên. */
export const formatPhone = (phone: string) => {
    const digits = phone.replace(/[\s.-]/g, "").replace(/^\+84/, "0");
    if (/^0\d{9}$/.test(digits)) return digits.replace(/^(\d{4})(\d{3})(\d{3})$/, "$1 $2 $3");
    if (/^0\d{10}$/.test(digits)) return digits.replace(/^(\d{4})(\d{3})(\d{4})$/, "$1 $2 $3");
    return phone;
};

const numberFormatter = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });

/** Hiển thị số theo kiểu Việt Nam (chỉ để đọc, không đổi dữ liệu): 1234567.5 → "1.234.567,5". Nhận cả chuỗi số ("72.5"). */
export const formatNumber = (value: number | string) => {
    const number = typeof value === "number" ? value : Number(value);
    return value === "" || Number.isNaN(number) ? String(value) : numberFormatter.format(number);
};

/**
 * Hiển thị số đang nhập theo kiểu Việt Nam: chấm ngăn hàng nghìn, phẩy thập phân.
 * Nhận giá trị thô ("111111111.1") và giữ nguyên phần thập phân đang gõ dở ("12." → "12,").
 */
export const formatNumberInput = (raw: string) => {
    const [integer, fraction] = raw.split(".");
    const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return fraction === undefined ? grouped : `${grouped},${fraction}`;
};

/** Ngược lại với `formatNumberInput`: bỏ dấu chấm hàng nghìn, phẩy thành chấm, bỏ ký tự khác. Không có `decimal` thì chỉ giữ chữ số. */
export const parseNumberInput = (display: string, decimal: boolean) => {
    const cleaned = display.replace(/\./g, "");
    if (!decimal) return cleaned.replace(/\D/g, "");
    const [integer, ...rest] = cleaned.split(",");
    const digits = integer.replace(/\D/g, "");
    return rest.length ? `${digits}.${rest.join("").replace(/\D/g, "")}` : digits;
};

/**
 * Tách nhóm số điện thoại đang nhập, khớp với `formatPhone`: 4-3-phần còn lại ("0988 000 001", "0243 826 1234").
 * Số bắt đầu bằng +84 tách thành "+84 988 000 001".
 */
export const formatPhoneInput = (raw: string) => {
    if (raw.startsWith("+")) {
        const digits = raw.slice(1);
        return ["+" + digits.slice(0, 2), digits.slice(2, 5), digits.slice(5, 8), digits.slice(8)].filter(Boolean).join(" ");
    }
    return [raw.slice(0, 4), raw.slice(4, 7), raw.slice(7)].filter(Boolean).join(" ");
};

/** Ngược lại với `formatPhoneInput`: chỉ giữ chữ số (và dấu "+" ở đầu). */
export const parsePhoneInput = (display: string) => {
    const trimmed = display.trim();
    return (trimmed.startsWith("+") ? "+" : "") + trimmed.replace(/\D/g, "");
};
