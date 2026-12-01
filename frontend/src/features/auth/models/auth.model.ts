import { AppError } from "@/core/errors";
import type { UserRole } from "./permission.model";

export type { UserRole } from "./permission.model";

/* ---------- Thực thể ---------- */

/** Người dùng đã đăng nhập (không bao giờ chứa mật khẩu). */
export interface AuthUser {
    id: string;
    name: string;
    email: string;
    role: UserRole;
}

/* ---------- Dữ liệu đầu vào của các use case ---------- */

export interface LoginInput {
    email: string;
    password: string;
    /** "Ghi nhớ 30 ngày". */
    remember: boolean;
}

export interface ResetPasswordInput {
    resetToken: string;
    password: string;
    confirmPassword: string;
}

export type LoginField = "email" | "password";
export type ResetPasswordField = "password" | "confirmPassword";

/* ---------- Quy tắc nghiệp vụ ---------- */

export const MIN_PASSWORD_LENGTH = 8;
export const RESET_OTP_LENGTH = 6;
export const REMEMBER_SESSION_DAYS = 30;

/* ---------- Lỗi nghiệp vụ ---------- */

export class InvalidCredentialsError extends AppError {
    constructor() {
        super("Email hoặc mật khẩu không đúng.");
    }
}

export class AccountLockedError extends AppError {
    constructor() {
        super("Tài khoản đã bị khoá. Vui lòng liên hệ quản trị viên.");
    }
}

/** Phiên không còn hợp lệ: tài khoản đã bị xoá hoặc khoá kể từ lần đăng nhập trước. */
export class SessionInvalidError extends AppError {
    constructor() {
        super("Phiên đăng nhập không còn hợp lệ. Vui lòng đăng nhập lại.");
    }
}

export class AccountNotFoundError extends AppError {
    constructor() {
        super("Không tìm thấy tài khoản với email này.");
    }
}

export class InvalidOtpError extends AppError {
    constructor() {
        super("Mã xác thực không đúng hoặc đã hết hạn.");
    }
}

export class ResetSessionExpiredError extends AppError {
    constructor() {
        super("Phiên đặt lại mật khẩu đã hết hạn. Vui lòng thực hiện lại.");
    }
}
