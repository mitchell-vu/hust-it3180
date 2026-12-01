import { ValidationError } from "@/core/errors";
import { type LoginField, type LoginInput, MIN_PASSWORD_LENGTH, RESET_OTP_LENGTH, type ResetPasswordField } from "./auth.model";

/**
 * Quy tắc kiểm tra dữ liệu nhập của feature auth — hàm thuần, không phụ thuộc React.
 * Mỗi hàm `assert*` ném `ValidationError` (lỗi gắn theo từng trường) nếu dữ liệu không hợp lệ.
 */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const emailError = (email: string): string | undefined => {
    if (!email.trim()) return "Vui lòng nhập email.";
    if (!EMAIL_PATTERN.test(email.trim())) return "Email không hợp lệ.";
};

const assertNoErrors = <F extends string>(errors: Partial<Record<F, string | undefined>>) => {
    const present = Object.fromEntries(Object.entries(errors).filter(([, message]) => message)) as Partial<Record<F, string>>;
    if (Object.keys(present).length > 0) throw new ValidationError<F>(present);
};

export const assertValidLogin = ({ email, password }: Pick<LoginInput, "email" | "password">) =>
    assertNoErrors<LoginField>({
        email: emailError(email),
        password: password ? undefined : "Vui lòng nhập mật khẩu.",
    });

export const assertValidEmail = (email: string) => assertNoErrors<"email">({ email: emailError(email) });

export const assertValidOtp = (otp: string) =>
    assertNoErrors<"otp">({
        otp: /^\d+$/.test(otp) && otp.length === RESET_OTP_LENGTH ? undefined : `Vui lòng nhập đủ ${RESET_OTP_LENGTH} chữ số.`,
    });

export const assertValidNewPassword = (password: string, confirmPassword: string) =>
    assertNoErrors<ResetPasswordField>({
        password: password.length >= MIN_PASSWORD_LENGTH ? undefined : `Mật khẩu phải có ít nhất ${MIN_PASSWORD_LENGTH} ký tự.`,
        confirmPassword: confirmPassword === password ? undefined : "Mật khẩu xác nhận không khớp.",
    });
