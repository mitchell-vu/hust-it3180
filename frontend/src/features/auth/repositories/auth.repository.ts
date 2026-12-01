import type { AuthUser } from "../models/auth.model";

/**
 * Hợp đồng truy cập dữ liệu xác thực, bám theo các endpoint backend dự kiến:
 *   POST /auth/login                  → login
 *   POST /auth/forgot-password        → requestPasswordReset
 *   POST /auth/forgot-password/verify → verifyResetOtp
 *   POST /auth/reset-password         → resetPassword
 *
 * Hiện dùng `MockAuthRepository`. Khi có Spring Boot, viết `ApiAuthRepository`
 * implement interface này rồi đổi trong `auth.container.ts`; Service/ViewModel/View giữ nguyên.
 */
export interface AuthRepository {
    /** @throws InvalidCredentialsError */
    login(email: string, password: string): Promise<AuthUser>;

    /** Gửi OTP về email. @throws AccountNotFoundError */
    requestPasswordReset(email: string): Promise<void>;

    /** Đổi OTP lấy reset token dùng một lần. @throws InvalidOtpError */
    verifyResetOtp(email: string, otp: string): Promise<string>;

    /** @throws ResetSessionExpiredError */
    resetPassword(resetToken: string, newPassword: string): Promise<void>;
}
