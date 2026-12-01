import { type AccountRecord, mockDb, simulateLatency } from "@/mocks/mock-database";
import {
    AccountLockedError,
    AccountNotFoundError,
    type AuthUser,
    InvalidCredentialsError,
    InvalidOtpError,
    ResetSessionExpiredError,
    SessionInvalidError,
} from "../models/auth.model";
import type { AuthRepository } from "./auth.repository";

/** OTP fix cứng, giả lập mã được gửi qua email. */
export const MOCK_RESET_OTP = "123456";

const toAuthUser = ({ id, name, email, role }: AccountRecord): AuthUser => ({ id, name, email, role });

/** Giả lập backend ngay trên trình duyệt, dữ liệu nằm trong `mockDb`. */
export class MockAuthRepository implements AuthRepository {
    /** reset token → id tài khoản */
    private readonly resetTokens = new Map<string, string>();

    async login(email: string, password: string): Promise<AuthUser> {
        await simulateLatency();
        const account = mockDb.accounts.findByEmail(email);
        if (!account || account.password !== password) throw new InvalidCredentialsError();
        if (account.status === "locked") throw new AccountLockedError();
        return toAuthUser(account);
    }

    async getCurrentUser(userId: string): Promise<AuthUser> {
        await simulateLatency(150);
        const account = mockDb.accounts.findById(userId);
        if (!account || account.status === "locked") throw new SessionInvalidError();
        return toAuthUser(account);
    }

    async requestPasswordReset(email: string): Promise<void> {
        await simulateLatency();
        if (!mockDb.accounts.findByEmail(email)) throw new AccountNotFoundError();
    }

    async verifyResetOtp(email: string, otp: string): Promise<string> {
        await simulateLatency();
        const account = mockDb.accounts.findByEmail(email);
        if (!account || otp !== MOCK_RESET_OTP) throw new InvalidOtpError();

        const token = crypto.randomUUID();
        this.resetTokens.set(token, account.id);
        return token;
    }

    async resetPassword(resetToken: string, newPassword: string): Promise<void> {
        await simulateLatency();
        const accountId = this.resetTokens.get(resetToken);
        if (!accountId || !mockDb.accounts.update(accountId, { password: newPassword })) throw new ResetSessionExpiredError();
        this.resetTokens.delete(resetToken);
    }
}
