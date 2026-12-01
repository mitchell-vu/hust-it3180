import type { AuthUser } from "../models/auth.model";

/**
 * Hợp đồng truy cập dữ liệu xác thực, bám theo các endpoint backend dự kiến:
 *   POST /auth/login                  → login
 *   GET  /auth/me                     → getCurrentUser
 *   POST /auth/forgot-password        → requestPasswordReset
 *   POST /auth/forgot-password/verify → verifyResetOtp
 *   POST /auth/reset-password         → resetPassword
 *
 * Hiện dùng `MockAuthRepository`. Khi có backend NestJS, viết `ApiAuthRepository`
 * implement interface này rồi đổi trong `auth.container.ts`; ViewModel/View giữ nguyên.
 */
export interface AuthRepository {
    /** @throws InvalidCredentialsError | AccountLockedError */
    login(email: string, password: string): Promise<AuthUser>;

    /** Lấy lại thông tin mới nhất của người đang đăng nhập (vai trò có thể đã đổi). @throws SessionInvalidError */
    getCurrentUser(userId: string): Promise<AuthUser>;

    /** Gửi OTP về email. @throws AccountNotFoundError */
    requestPasswordReset(email: string): Promise<void>;

    /** Đổi OTP lấy reset token dùng một lần. @throws InvalidOtpError */
    verifyResetOtp(email: string, otp: string): Promise<string>;

    /** @throws ResetSessionExpiredError */
    resetPassword(resetToken: string, newPassword: string): Promise<void>;
}
