import { AppError } from "@/core/errors";
import type { UserRole } from "@/features/auth";

/** Hồ sơ của người đang đăng nhập. */
export interface Profile {
    id: string;
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    createdAt: string;
}

export interface UpdateProfileInput {
    name: string;
    phone: string;
}

export interface ChangePasswordInput {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
}

export type ProfileField = keyof UpdateProfileInput;
export type ChangePasswordField = keyof ChangePasswordInput;

export const MAX_NAME_LENGTH = 100;

export class WrongCurrentPasswordError extends AppError {
    constructor() {
        super("Mật khẩu hiện tại không đúng.");
    }
}
