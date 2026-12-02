import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ValidationError, getErrorMessage } from "@/core/errors";
import { toast } from "@/core/toast";
import { authRepository } from "../auth.container";
import { type AuthRouteState, LOGIN_PATH } from "../auth.routes";
import { MIN_PASSWORD_LENGTH, RESET_OTP_LENGTH, type ResetPasswordField } from "../models/auth.model";
import { assertValidEmail, assertValidNewPassword, assertValidOtp } from "../models/auth.validation";

export const FORGOT_PASSWORD_STEPS = ["email", "otp", "password", "done"] as const;
export type ForgotPasswordStep = (typeof FORGOT_PASSWORD_STEPS)[number];

type Field = "email" | "otp" | ResetPasswordField;

/**
 * Backend không cho biết email có tồn tại hay không (để không lộ danh sách tài khoản),
 * nên luôn chuyển sang bước OTP và nói theo kiểu "nếu có".
 */
const otpSentDescription = (email: string) => `Nếu ${email.trim()} có tài khoản trong hệ thống, mã xác thực đã được gửi tới hộp thư này.`;

/**
 * Luồng quên mật khẩu: email → OTP → mật khẩu mới → hoàn tất.
 * State chỉ sống trong màn hình; F5 giữa chừng sẽ quay về bước đầu.
 */
export const useForgotPasswordViewModel = () => {
    const navigate = useNavigate();
    const routeState = useLocation().state as AuthRouteState | null;

    const [step, setStep] = useState<ForgotPasswordStep>("email");
    const [email, setEmail] = useState(routeState?.email ?? "");
    const [otp, setOtp] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [resetToken, setResetToken] = useState<string>();

    const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isResending, setIsResending] = useState(false);

    const resetMessages = () => setFieldErrors({});

    /** Lỗi gắn được vào trường → hiện dưới trường đó; còn lại → `fallbackField` hoặc toast lỗi. */
    const handleError = (error: unknown, fallbackField?: Field) => {
        if (error instanceof ValidationError) setFieldErrors(error.fieldErrors);
        else if (fallbackField) setFieldErrors({ [fallbackField]: getErrorMessage(error) });
        else toast.add({ type: "error", title: "Không đặt lại được mật khẩu", description: getErrorMessage(error) });
    };

    const run = async (action: () => Promise<void>, fallbackField?: Field) => {
        resetMessages();
        setIsSubmitting(true);
        try {
            await action();
        } catch (error) {
            handleError(error, fallbackField);
        } finally {
            setIsSubmitting(false);
        }
    };

    /** Validate email rồi yêu cầu gửi OTP (dùng cho cả "Gửi mã" và "Gửi lại"). */
    const requestOtp = async () => {
        assertValidEmail(email);
        await authRepository.requestPasswordReset(email.trim());
    };

    const updateField = (field: Field, setter: (v: string) => void) => (value: string) => {
        setter(value);
        setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    };

    return {
        step,
        stepIndex: FORGOT_PASSWORD_STEPS.indexOf(step),
        totalSteps: FORGOT_PASSWORD_STEPS.length,
        otpLength: RESET_OTP_LENGTH,
        minPasswordLength: MIN_PASSWORD_LENGTH,

        email,
        otp,
        password,
        confirmPassword,
        fieldErrors,
        isSubmitting,
        isResending,
        loginLink: { href: LOGIN_PATH, state: { email } satisfies AuthRouteState },

        setEmail: updateField("email", setEmail),
        setOtp: updateField("otp", setOtp),
        setPassword: updateField("password", setPassword),
        setConfirmPassword: updateField("confirmPassword", setConfirmPassword),

        /** Bước 1 → gửi OTP. */
        submitEmail: () =>
            run(async () => {
                await requestOtp();
                setOtp("");
                setStep("otp");
                toast.add({ type: "success", title: "Đã gửi yêu cầu", description: otpSentDescription(email) });
            }, "email"),

        /** Bước 2 → xác thực OTP. Nhận `code` để gọi ngay khi nhập đủ số (state `otp` chưa kịp cập nhật). */
        submitOtp: (code: string = otp) =>
            run(async () => {
                assertValidOtp(code);
                setResetToken(await authRepository.verifyResetOtp(email.trim(), code));
                setStep("password");
            }, "otp"),

        resendOtp: async () => {
            resetMessages();
            setIsResending(true);
            try {
                await requestOtp();
                setOtp("");
                toast.add({ type: "success", title: "Đã gửi lại yêu cầu", description: otpSentDescription(email) });
            } catch (error) {
                handleError(error, "otp");
            } finally {
                setIsResending(false);
            }
        },

        changeEmail: () => {
            resetMessages();
            setStep("email");
        },

        /** Bước 3 → đặt mật khẩu mới. */
        submitNewPassword: () =>
            run(async () => {
                assertValidNewPassword(password, confirmPassword);
                await authRepository.resetPassword(resetToken ?? "", password);
                setStep("done");
            }),

        /** Bước 4 → về trang đăng nhập, điền sẵn email. */
        goToLogin: () => navigate(LOGIN_PATH, { replace: true, state: { email, passwordReset: true } satisfies AuthRouteState }),
    };
};

export type ForgotPasswordViewModel = ReturnType<typeof useForgotPasswordViewModel>;
