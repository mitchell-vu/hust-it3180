import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ValidationError, getErrorMessage } from "@/core/errors";
import { toast } from "@/core/toast";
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
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Vừa quay về từ luồng quên mật khẩu → báo thành công một lần (ref chặn StrictMode gọi effect 2 lần).
    const passwordResetNotified = useRef(false);
    useEffect(() => {
        if (!routeState?.passwordReset || passwordResetNotified.current) return;
        passwordResetNotified.current = true;
        toast.add({ type: "success", title: "Đã đặt lại mật khẩu", description: "Vui lòng đăng nhập bằng mật khẩu mới." });
    }, [routeState?.passwordReset]);

    const clearFieldError = (field: LoginField) => setFieldErrors((prev) => ({ ...prev, [field]: undefined }));

    const submit = async () => {
        setFieldErrors({});
        setIsSubmitting(true);
        try {
            await login({ email, password, remember });
            navigate(routeState?.from ?? "/", { replace: true });
        } catch (error) {
            if (error instanceof ValidationError) setFieldErrors(error.fieldErrors);
            else toast.add({ type: "error", title: "Đăng nhập không thành công", description: getErrorMessage(error) });
            setIsSubmitting(false);
        }
    };

    return {
        email,
        password,
        remember,
        fieldErrors,
        isSubmitting,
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
