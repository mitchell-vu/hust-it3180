import { useState } from "react";
import { ValidationError, getErrorMessage } from "@/core/errors";
import { toast } from "@/core/toast";
import type { UserRole } from "@/features/auth";
import { type CreateUserField, type CreateUserInput, EmailAlreadyExistsError, type UserAccount } from "../models/user.model";
import { assertValidNewUser, generateTemporaryPassword } from "../models/user.validation";
import { userRepository } from "../user-management.container";

/** Form "Tạo tài khoản" (luồng 1 — đăng ký tài khoản cho thành viên BQT). */
export const useCreateUserViewModel = (onCreated: (user: UserAccount) => void) => {
    const [values, setValues] = useState<CreateUserInput>(() => ({
        name: "",
        email: "",
        phone: "",
        role: "accountant",
        password: generateTemporaryPassword(),
    }));
    const [fieldErrors, setFieldErrors] = useState<Partial<Record<CreateUserField, string>>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const setField = (field: Exclude<CreateUserField, "role">) => (value: string) => {
        setValues((prev) => ({ ...prev, [field]: value }));
        setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    };

    return {
        values,
        fieldErrors,
        isSubmitting,

        setName: setField("name"),
        setEmail: setField("email"),
        setPhone: setField("phone"),
        setPassword: setField("password"),
        setRole: (role: UserRole) => setValues((prev) => ({ ...prev, role })),
        regeneratePassword: () => setField("password")(generateTemporaryPassword()),

        submit: async () => {
            setFieldErrors({});
            setIsSubmitting(true);
            try {
                assertValidNewUser(values);
                onCreated(await userRepository.create({ ...values, email: values.email.trim() }));
            } catch (error) {
                if (error instanceof ValidationError) setFieldErrors(error.fieldErrors);
                else if (error instanceof EmailAlreadyExistsError) setFieldErrors({ email: error.message });
                else toast.add({ type: "error", title: "Không tạo được tài khoản", description: getErrorMessage(error) });
                setIsSubmitting(false);
            }
        },
    };
};
