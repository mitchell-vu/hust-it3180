import { assertNoErrors, maxLengthError, optionalPhoneError, requiredError } from "@/core/validation";
import { newPasswordError } from "@/features/auth";
import { type ChangePasswordField, type ChangePasswordInput, MAX_NAME_LENGTH, type ProfileField, type UpdateProfileInput } from "./account.model";

export const assertValidProfile = ({ name, phone }: UpdateProfileInput) =>
    assertNoErrors<ProfileField>({
        name: requiredError(name, "họ tên") ?? maxLengthError(name, MAX_NAME_LENGTH, "Họ tên"),
        phone: optionalPhoneError(phone),
    });

export const assertValidPasswordChange = ({ currentPassword, newPassword, confirmPassword }: ChangePasswordInput) =>
    assertNoErrors<ChangePasswordField>({
        currentPassword: currentPassword ? undefined : "Vui lòng nhập mật khẩu hiện tại.",
        newPassword: newPasswordError(newPassword) ?? (newPassword === currentPassword ? "Mật khẩu mới phải khác mật khẩu hiện tại." : undefined),
        confirmPassword: confirmPassword === newPassword ? undefined : "Mật khẩu xác nhận không khớp.",
    });
