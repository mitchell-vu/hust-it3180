import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ValidationError, getErrorMessage } from "@/core/errors";
import { type AuthRouteState, FORGOT_PASSWORD_PATH } from "../auth.routes";
import type { LoginField } from "../models/auth.model";
import { useAuthSession } from "./auth-session";

/** State + hành động của màn đăng nhập. View chỉ việc hiển thị và gọi hàm. */
export const useLoginViewModel = () => {
    const { login } = useAuthSession();
    const navigate = useNavigate();
    const routeState = useLocation().state as AuthRouteState | null;

    const [email, setEmail] = useState(routeState?.email ?? "");
    const [password, setPassword] = useState("");
    const [remember, setRemember] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<Partial<Record<LoginField, string>>>({});
    const [formError, setFormError] = useState<string>();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const clearFieldError = (field: LoginField) => setFieldErrors((prev) => ({ ...prev, [field]: undefined }));

    const submit = async () => {
        setFormError(undefined);
        setFieldErrors({});
        setIsSubmitting(true);
        try {
            await login({ email, password, remember });
            navigate(routeState?.from ?? "/", { replace: true });
        } catch (error) {
            if (error instanceof ValidationError) setFieldErrors(error.fieldErrors);
            else setFormError(getErrorMessage(error));
            setIsSubmitting(false);
        }
    };

    return {
        email,
        password,
        remember,
        fieldErrors,
        formError,
        isSubmitting,
        /** Hiện khi vừa quay về từ luồng quên mật khẩu. */
        successMessage: routeState?.passwordReset && !formError ? "Đặt lại mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới." : undefined,
        forgotPasswordLink: { href: FORGOT_PASSWORD_PATH, state: { email } satisfies AuthRouteState },

        setEmail: (value: string) => {
            setEmail(value);
            clearFieldError("email");
        },
        setPassword: (value: string) => {
            setPassword(value);
            clearFieldError("password");
        },
        setRemember,
        submit,
    };
};

export type LoginViewModel = ReturnType<typeof useLoginViewModel>;
