import { ValidationError } from "./errors";

/** Hàm kiểm tra dữ liệu dùng chung cho mọi feature. Trả về câu báo lỗi, hoặc `undefined` nếu hợp lệ. */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Số điện thoại Việt Nam: 0xxxxxxxxx hoặc +84xxxxxxxxx (10 số). */
const VN_PHONE_PATTERN = /^(0|\+84)(3|5|7|8|9)\d{8}$/;

export const emailError = (email: string): string | undefined => {
    if (!email.trim()) return "Vui lòng nhập email.";
    if (!EMAIL_PATTERN.test(email.trim())) return "Email không hợp lệ.";
};

export const requiredError = (value: string, label: string): string | undefined => (value.trim() ? undefined : `Vui lòng nhập ${label}.`);

export const maxLengthError = (value: string, max: number, label: string): string | undefined =>
    value.trim().length > max ? `${label} tối đa ${max} ký tự.` : undefined;

/** Số điện thoại không bắt buộc; nếu có thì phải đúng định dạng. */
export const optionalPhoneError = (phone: string): string | undefined =>
    phone.trim() && !VN_PHONE_PATTERN.test(phone.replace(/[\s.-]/g, "")) ? "Số điện thoại không hợp lệ." : undefined;

/** Ném `ValidationError` nếu có ít nhất một trường lỗi. */
export const assertNoErrors = <F extends string>(errors: Partial<Record<F, string | undefined>>) => {
    const present = Object.fromEntries(Object.entries(errors).filter(([, message]) => message)) as Partial<Record<F, string>>;
    if (Object.keys(present).length > 0) throw new ValidationError<F>(present);
};
