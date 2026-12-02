import { translateApiError } from "@/core/http/api-error";
import { httpClient } from "@/core/http/http-client";
import { type TokenPair, tokenStore } from "@/core/http/token-store";
import {
    AccountLockedError,
    type AuthUser,
    InvalidCredentialsError,
    InvalidOtpError,
    ResetSessionExpiredError,
    SessionInvalidError,
} from "../models/auth.model";
import type { UserRole } from "../models/permission.model";
import type { AuthRepository } from "./auth.repository";

interface AuthUserDto {
    id: string;
    name: string;
    email: string;
    role: UserRole;
}

const toAuthUser = ({ id, name, email, role }: AuthUserDto): AuthUser => ({ id, name, email, role });

export class ApiAuthRepository implements AuthRepository {
    async login(email: string, password: string, remember: boolean): Promise<AuthUser> {
        const result = await httpClient.post<TokenPair & { user: AuthUserDto }>("/auth/login", { email, password, remember }, { skipAuth: true }).catch(
            translateApiError({
                INVALID_CREDENTIALS: () => new InvalidCredentialsError(),
                ACCOUNT_LOCKED: () => new AccountLockedError(),
            }),
        );
        tokenStore.save(result, remember);
        return toAuthUser(result.user);
    }

    async getCurrentUser(): Promise<AuthUser> {
        if (!tokenStore.hasSession) throw new SessionInvalidError();
        const user = await httpClient
            .get<AuthUserDto>("/auth/me")
            .catch(translateApiError({ UNAUTHENTICATED: () => new SessionInvalidError(), INVALID_REFRESH_TOKEN: () => new SessionInvalidError() }));
        return toAuthUser(user);
    }

    async logout(): Promise<void> {
        const refreshToken = tokenStore.refreshToken;
        tokenStore.clear();
        if (!refreshToken) return;
        // Đăng xuất phía client đã xong; thu hồi ở backend là "best effort" (mất mạng thì token tự hết hạn).
        await httpClient.post("/auth/logout", { refreshToken }, { skipAuth: true }).catch(() => undefined);
    }

    async requestPasswordReset(email: string): Promise<void> {
        await httpClient.post("/auth/forgot-password", { email }, { skipAuth: true }).catch(translateApiError());
    }

    async verifyResetOtp(email: string, otp: string): Promise<string> {
        const { resetToken } = await httpClient
            .post<{ resetToken: string }>("/auth/forgot-password/verify", { email, otp }, { skipAuth: true })
            .catch(translateApiError({ INVALID_OTP: () => new InvalidOtpError() }));
        return resetToken;
    }

    async resetPassword(resetToken: string, newPassword: string): Promise<void> {
        await httpClient
            .post("/auth/reset-password", { resetToken, password: newPassword }, { skipAuth: true })
            .catch(translateApiError({ RESET_SESSION_EXPIRED: () => new ResetSessionExpiredError() }));
    }
}
