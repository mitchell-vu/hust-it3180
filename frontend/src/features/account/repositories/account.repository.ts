import type { Profile, UpdateProfileInput } from "../models/account.model";

/**
 * Tài khoản của chính người đang đăng nhập (backend xác định người dùng qua access token):
 *   GET   /me                  → getProfile
 *   PATCH /me                  → updateProfile
 *   POST  /me/change-password  → changePassword
 */
export interface AccountRepository {
    getProfile(): Promise<Profile>;
    /** @throws ValidationError */
    updateProfile(input: UpdateProfileInput): Promise<Profile>;
    /** Đăng xuất các thiết bị khác; thiết bị này nhận token mới. @throws WrongCurrentPasswordError | ValidationError */
    changePassword(currentPassword: string, newPassword: string): Promise<void>;
}
