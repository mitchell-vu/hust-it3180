import { assertNoErrors, emailError } from "@/core/validation";
import { type LoginField, type LoginInput, MIN_PASSWORD_LENGTH, RESET_OTP_LENGTH, type ResetPasswordField } from "./auth.model";

/**
 * Quy tắc kiểm tra dữ liệu nhập của feature auth — hàm thuần, không phụ thuộc React.
 * Mỗi hàm `assert*` ném `ValidationError` (lỗi gắn theo từng trường) nếu dữ liệu không hợp lệ.
 */

export const newPasswordError = (password: string): string | undefined =>
    password.length >= MIN_PASSWORD_LENGTH ? undefined : `Mật khẩu phải có ít nhất ${MIN_PASSWORD_LENGTH} ký tự.`;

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
        password: newPasswordError(password),
        confirmPassword: confirmPassword === password ? undefined : "Mật khẩu xác nhận không khớp.",
    });
