import { translateApiError } from "@/core/http/api-error";
import { httpClient } from "@/core/http/http-client";
import { type TokenPair, tokenStore } from "@/core/http/token-store";
import type { UserRole } from "@/features/auth";
import { type Profile, type UpdateProfileInput, WrongCurrentPasswordError } from "../models/account.model";
import type { AccountRepository } from "./account.repository";

interface ProfileDto {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    role: UserRole;
    createdAt: string;
}

const toProfile = ({ id, name, email, phone, role, createdAt }: ProfileDto): Profile => ({ id, name, email, phone: phone ?? "", role, createdAt });

export class ApiAccountRepository implements AccountRepository {
    async getProfile(): Promise<Profile> {
        return toProfile(await httpClient.get<ProfileDto>("/me"));
    }

    async updateProfile({ name, phone }: UpdateProfileInput): Promise<Profile> {
        const profile = await httpClient.patch<ProfileDto>("/me", { name: name.trim(), phone: phone.trim() }).catch(translateApiError());
        return toProfile(profile);
    }

    async changePassword(currentPassword: string, newPassword: string): Promise<void> {
        const tokens = await httpClient
            .post<TokenPair>("/me/change-password", { currentPassword, newPassword })
            .catch(translateApiError({ WRONG_CURRENT_PASSWORD: () => new WrongCurrentPasswordError() }));
        // Backend đã thu hồi mọi refresh token cũ: lưu cặp mới để thiết bị này vẫn đăng nhập.
        tokenStore.update(tokens);
    }
}
