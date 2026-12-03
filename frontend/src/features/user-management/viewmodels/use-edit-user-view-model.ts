import { useState } from "react";
import { ValidationError, getErrorMessage } from "@/core/errors";
import { toast } from "@/core/toast";
import type { UserRole } from "@/features/auth";
import { EmailAlreadyExistsError, type UpdateUserField, type UpdateUserInput, type UserAccount } from "../models/user.model";
import { assertValidTemporaryPassword, assertValidUserUpdate, generateTemporaryPassword } from "../models/user.validation";
import { userRepository } from "../user-management.container";

/** Form "Sửa tài khoản": họ tên, email, SĐT, vai trò, kèm đặt lại mật khẩu tạm cho thành viên khác. */
export const useEditUserViewModel = (user: UserAccount, isSelf: boolean, onSaved: (user: UserAccount) => void) => {
    const initial: UpdateUserInput = { name: user.name, email: user.email, phone: user.phone, role: user.role };
    const [values, setValues] = useState<UpdateUserInput>(initial);
    const [fieldErrors, setFieldErrors] = useState<Partial<Record<UpdateUserField, string>>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [password, setPasswordValue] = useState(generateTemporaryPassword);
    const [passwordError, setPasswordError] = useState<string>();
    const [isResetting, setIsResetting] = useState(false);
    const [resetDone, setResetDone] = useState(false);

    const setField = (field: Exclude<UpdateUserField, "role">) => (value: string) => {
        setValues((prev) => ({ ...prev, [field]: value }));
        setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    };
    const setPassword = (value: string) => {
        setPasswordValue(value);
        setPasswordError(undefined);
        setResetDone(false);
    };

    const isChanged = (Object.keys(initial) as UpdateUserField[]).some((key) => values[key].trim() !== initial[key].trim());

    return {
        values,
        fieldErrors,
        isSubmitting,
        isChanged,
        /** Không tự đổi vai trò / đặt lại mật khẩu của chính mình (dùng Cài đặt tài khoản). */
        canChangeRole: !isSelf,
        canResetPassword: !isSelf,

        setName: setField("name"),
        setEmail: setField("email"),
        setPhone: setField("phone"),
        setRole: (role: UserRole) => setValues((prev) => ({ ...prev, role })),

        submit: async () => {
            setFieldErrors({});
            setIsSubmitting(true);
            try {
                assertValidUserUpdate(values);
                onSaved(await userRepository.update(user.id, values));
            } catch (error) {
                if (error instanceof ValidationError) setFieldErrors(error.fieldErrors);
                else if (error instanceof EmailAlreadyExistsError) setFieldErrors({ email: error.message });
                else toast.add({ type: "error", title: "Không lưu được tài khoản", description: getErrorMessage(error) });
                setIsSubmitting(false);
            }
        },

        password,
        passwordError,
        isResetting,
        resetDone,
        setPassword,
        regeneratePassword: () => setPassword(generateTemporaryPassword()),
        resetPassword: async () => {
            setIsResetting(true);
            try {
                assertValidTemporaryPassword(password);
                await userRepository.resetPassword(user.id, password);
                setResetDone(true);
                toast.add({ type: "success", title: "Đã đặt lại mật khẩu", description: `Hãy gửi mật khẩu tạm mới cho ${user.name}.` });
            } catch (error) {
                if (error instanceof ValidationError) setPasswordError(error.fieldErrors.password);
                else toast.add({ type: "error", title: "Không đặt lại được mật khẩu", description: getErrorMessage(error) });
            } finally {
                setIsResetting(false);
            }
        },
    };
};
