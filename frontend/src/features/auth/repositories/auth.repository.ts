import type { AuthUser } from "../models/auth.model";

/**
 * Hợp đồng truy cập dữ liệu xác thực (backend NestJS):
 *   POST /auth/login                  → login
 *   GET  /auth/me                     → getCurrentUser
 *   POST /auth/logout                 → logout
 *   POST /auth/forgot-password        → requestPasswordReset
 *   POST /auth/forgot-password/verify → verifyResetOtp
 *   POST /auth/reset-password         → resetPassword
 * Token (access + refresh) do repository lưu vào `tokenStore`; ViewModel không đụng tới token.
 */
export interface AuthRepository {
    /** `remember`: "Ghi nhớ 30 ngày". @throws InvalidCredentialsError | AccountLockedError | ValidationError */
    login(email: string, password: string, remember: boolean): Promise<AuthUser>;

    /** Thông tin mới nhất của người đang đăng nhập (vai trò có thể đã đổi). @throws SessionInvalidError */
    getCurrentUser(): Promise<AuthUser>;

    /** Thu hồi phiên ở backend và xoá token. Không bao giờ ném lỗi. */
    logout(): Promise<void>;

    /**
     * Yêu cầu gửi OTP về email. Backend không cho biết email có tồn tại hay không
     * (để không lộ danh sách tài khoản), nên hàm này thành công với mọi email hợp lệ.
     */
    requestPasswordReset(email: string): Promise<void>;

    /** Đổi OTP lấy reset token dùng một lần. @throws InvalidOtpError */
    verifyResetOtp(email: string, otp: string): Promise<string>;

    /** @throws ResetSessionExpiredError | ValidationError */
    resetPassword(resetToken: string, newPassword: string): Promise<void>;
}
