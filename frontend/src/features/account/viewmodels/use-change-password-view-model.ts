import { useState } from "react";
import { ValidationError, getErrorMessage } from "@/core/errors";
import { toast } from "@/core/toast";
import { MIN_PASSWORD_LENGTH, useAuthSession } from "@/features/auth";
import { accountRepository } from "../account.container";
import { type ChangePasswordField, type ChangePasswordInput, WrongCurrentPasswordError } from "../models/account.model";
import { assertValidPasswordChange } from "../models/account.validation";

const EMPTY: ChangePasswordInput = { currentPassword: "", newPassword: "", confirmPassword: "" };

/** Đổi mật khẩu khi đã đăng nhập (cần nhập mật khẩu hiện tại). */
export const useChangePasswordViewModel = () => {
    const { user } = useAuthSession();

    const [values, setValues] = useState<ChangePasswordInput>(EMPTY);
    const [fieldErrors, setFieldErrors] = useState<Partial<Record<ChangePasswordField, string>>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const setField = (field: ChangePasswordField) => (value: string) => {
        setValues((prev) => ({ ...prev, [field]: value }));
        setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    };

    return {
        values,
        fieldErrors,
        isSubmitting,
        minPasswordLength: MIN_PASSWORD_LENGTH,
        /** Email của tài khoản, cho trình quản lý mật khẩu. */
        username: user?.email ?? "",

        setCurrentPassword: setField("currentPassword"),
        setNewPassword: setField("newPassword"),
        setConfirmPassword: setField("confirmPassword"),

        submit: async () => {
            setFieldErrors({});
            setIsSubmitting(true);
            try {
                assertValidPasswordChange(values);
                await accountRepository.changePassword(user!.id, values.currentPassword, values.newPassword);
                setValues(EMPTY);
                toast.add({ type: "success", title: "Đã đổi mật khẩu", description: "Lần đăng nhập sau hãy dùng mật khẩu mới." });
            } catch (error) {
                if (error instanceof ValidationError) setFieldErrors(error.fieldErrors);
                else if (error instanceof WrongCurrentPasswordError) setFieldErrors({ currentPassword: error.message });
                else toast.add({ type: "error", title: "Không đổi được mật khẩu", description: getErrorMessage(error) });
            } finally {
                setIsSubmitting(false);
            }
        },
    };
};
