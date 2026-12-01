import { AccountNotFoundError, type AuthUser, InvalidCredentialsError, InvalidOtpError, ResetSessionExpiredError } from "../models/auth.model";
import type { AuthRepository } from "./auth.repository";

interface MockAccount extends AuthUser {
    password: string;
}

/** Tài khoản do Admin cấp. Không có luồng tự đăng ký. */
const MOCK_ACCOUNTS: MockAccount[] = [
    { id: "u-admin", name: "Quản trị viên", email: "admin@bluemoon.vn", password: "Admin@123", role: "admin" },
    { id: "u-staff-01", name: "Nhân viên thu phí", email: "nhanvien@bluemoon.vn", password: "Staff@123", role: "staff" },
];

/** OTP fix cứng, giả lập mã được gửi qua email. */
export const MOCK_RESET_OTP = "123456";

/** Mật khẩu đã đổi qua "Quên mật khẩu", lưu lại để F5 vẫn đăng nhập được bằng mật khẩu mới. */
const PASSWORD_OVERRIDES_KEY = "bluemoon.auth.password-overrides";

const NETWORK_DELAY_MS = 400;

const delay = () => new Promise((resolve) => setTimeout(resolve, NETWORK_DELAY_MS));
const normalize = (email: string) => email.trim().toLowerCase();

/** Giả lập backend ngay trên trình duyệt. */
export class MockAuthRepository implements AuthRepository {
    /** reset token → email */
    private readonly resetTokens = new Map<string, string>();

    async login(email: string, password: string): Promise<AuthUser> {
        await delay();
        const account = this.findAccount(email);
        if (!account || this.passwordOf(account) !== password) {
            throw new InvalidCredentialsError();
        }
        return toUser(account);
    }

    async requestPasswordReset(email: string): Promise<void> {
        await delay();
        if (!this.findAccount(email)) throw new AccountNotFoundError();
    }

    async verifyResetOtp(email: string, otp: string): Promise<string> {
        await delay();
        if (!this.findAccount(email) || otp !== MOCK_RESET_OTP) throw new InvalidOtpError();

        const token = crypto.randomUUID();
        this.resetTokens.set(token, normalize(email));
        return token;
    }

    async resetPassword(resetToken: string, newPassword: string): Promise<void> {
        await delay();
        const email = this.resetTokens.get(resetToken);
        if (!email) throw new ResetSessionExpiredError();

        this.writeOverrides({ ...this.readOverrides(), [email]: newPassword });
        this.resetTokens.delete(resetToken);
    }

    /* ---------- private ---------- */

    private findAccount(email: string) {
        return MOCK_ACCOUNTS.find((a) => a.email.toLowerCase() === normalize(email));
    }

    private passwordOf(account: MockAccount) {
        return this.readOverrides()[account.email.toLowerCase()] ?? account.password;
    }

    private readOverrides(): Record<string, string> {
        try {
            return JSON.parse(localStorage.getItem(PASSWORD_OVERRIDES_KEY) ?? "{}");
        } catch {
            return {};
        }
    }

    private writeOverrides(overrides: Record<string, string>) {
        localStorage.setItem(PASSWORD_OVERRIDES_KEY, JSON.stringify(overrides));
    }
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const toUser = ({ password: _password, ...user }: MockAccount): AuthUser => user;
