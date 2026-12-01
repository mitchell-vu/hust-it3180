import type { Profile, UpdateProfileInput } from "../models/account.model";

/**
 * Tài khoản của chính người đang đăng nhập. Endpoint backend dự kiến:
 *   GET   /me                  → getProfile
 *   PATCH /me                  → updateProfile
 *   POST  /me/change-password  → changePassword
 */
export interface AccountRepository {
    getProfile(userId: string): Promise<Profile>;
    updateProfile(userId: string, input: UpdateProfileInput): Promise<Profile>;
    /** @throws WrongCurrentPasswordError */
    changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void>;
}
