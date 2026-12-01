import { ArrowLeft, CheckCircle, Key01, Lock01, Mail01 } from "@untitledui/icons";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { PinInput } from "@/components/base/input/pin-input";
import { FeaturedIcon } from "@/components/foundations/featured-icon/featured-icon";
import { cx } from "@/utils/cx";
import { type ForgotPasswordViewModel, useForgotPasswordViewModel } from "../viewmodels/use-forgot-password-view-model";
import { AuthHeader } from "./components/auth-header";
import { FormAlert } from "./components/form-alert";

type StepProps = { vm: ForgotPasswordViewModel };

export const ForgotPasswordView = () => {
    const vm = useForgotPasswordViewModel();

    return (
        <section className="flex min-h-screen flex-col bg-primary">
            <div className="flex flex-1 justify-center px-4 py-12 md:items-center md:px-8 md:py-24">
                <div className="flex w-full flex-col gap-8 sm:max-w-90">
                    {vm.step === "email" && <EmailStep vm={vm} />}
                    {vm.step === "otp" && <OtpStep vm={vm} />}
                    {vm.step === "password" && <PasswordStep vm={vm} />}
                    {vm.step === "done" && <DoneStep vm={vm} />}
                </div>
            </div>

            <StepDots current={vm.stepIndex} total={vm.totalSteps} />
        </section>
    );
};

/* ---------- Bước 1: nhập email ---------- */

const EmailStep = ({ vm }: StepProps) => (
    <>
        <AuthHeader icon={<StepIcon icon={Key01} />} title="Quên mật khẩu?" description="Đừng lo, chúng tôi sẽ gửi mã xác thực về email của bạn." />

        <form
            noValidate
            onSubmit={(e) => {
                e.preventDefault();
                vm.submitEmail();
            }}
            className="relative z-10 flex flex-col gap-6"
        >
            <Input
                autoFocus
                label="Email"
                type="email"
                name="email"
                autoComplete="username"
                placeholder="Nhập email của bạn"
                value={vm.email}
                onChange={vm.setEmail}
                isInvalid={!!vm.fieldErrors.email}
                hint={vm.fieldErrors.email}
            />

            <Button type="submit" size="lg" isLoading={vm.isSubmitting} showTextWhileLoading>
                Gửi mã xác thực
            </Button>
        </form>

        <BackToLogin vm={vm} />
    </>
);

/* ---------- Bước 2: nhập OTP ---------- */

const OtpStep = ({ vm }: StepProps) => (
    <>
        <AuthHeader
            icon={<StepIcon icon={Mail01} />}
            title="Kiểm tra email"
            description={
                <>
                    Chúng tôi đã gửi mã xác thực tới <span className="font-medium text-secondary">{vm.email}</span>
                </>
            }
        />

        <form
            noValidate
            onSubmit={(e) => {
                e.preventDefault();
                vm.submitOtp();
            }}
            className="relative z-10 flex flex-col gap-6"
        >
            <PinInput size="xs" invalid={!!vm.fieldErrors.otp} className="items-center">
                <PinInput.Group
                    autoFocus
                    maxLength={vm.otpLength}
                    inputMode="numeric"
                    pattern="^[0-9]*$"
                    value={vm.otp}
                    onChange={vm.setOtp}
                    onComplete={vm.submitOtp}
                    containerClassName="justify-center"
                >
                    {Array.from({ length: vm.otpLength }, (_, i) => (
                        <PinInput.Slot key={i} index={i} />
                    ))}
                </PinInput.Group>
                {vm.fieldErrors.otp && <PinInput.Description isInvalid>{vm.fieldErrors.otp}</PinInput.Description>}
            </PinInput>

            {vm.notice && (
                <p role="status" className="text-center text-sm text-success-primary">
                    {vm.notice}
                </p>
            )}

            <Button type="submit" size="lg" isLoading={vm.isSubmitting} showTextWhileLoading>
                Xác thực
            </Button>
        </form>

        <div className="flex flex-col items-center gap-3 text-sm">
            <p className="flex gap-1 text-tertiary">
                Chưa nhận được email?
                <Button color="link-color" size="md" onPress={vm.resendOtp} isDisabled={vm.isResending}>
                    Gửi lại
                </Button>
            </p>
            <Button color="link-gray" size="md" onPress={vm.changeEmail}>
                Dùng email khác
            </Button>
        </div>

        <BackToLogin vm={vm} />
    </>
);

/* ---------- Bước 3: đặt mật khẩu mới ---------- */

const PasswordStep = ({ vm }: StepProps) => (
    <>
        <AuthHeader icon={<StepIcon icon={Lock01} />} title="Đặt mật khẩu mới" description={`Mật khẩu phải có ít nhất ${vm.minPasswordLength} ký tự.`} />

        <form
            noValidate
            onSubmit={(e) => {
                e.preventDefault();
                vm.submitNewPassword();
            }}
            className="relative z-10 flex flex-col gap-6"
        >
            <div className="flex flex-col gap-5">
                <Input
                    autoFocus
                    aria-label="Mật khẩu mới"
                    type="password"
                    name="new-password"
                    autoComplete="new-password"
                    placeholder="Nhập mật khẩu mới"
                    value={vm.password}
                    onChange={vm.setPassword}
                    isInvalid={!!vm.fieldErrors.password}
                    hint={vm.fieldErrors.password}
                />
                <Input
                    aria-label="Xác nhận mật khẩu"
                    type="password"
                    name="confirm-password"
                    autoComplete="new-password"
                    placeholder="Nhập lại mật khẩu"
                    value={vm.confirmPassword}
                    onChange={vm.setConfirmPassword}
                    isInvalid={!!vm.fieldErrors.confirmPassword}
                    hint={vm.fieldErrors.confirmPassword}
                />
            </div>

            {vm.formError && <FormAlert type="error">{vm.formError}</FormAlert>}

            <Button type="submit" size="lg" isLoading={vm.isSubmitting} showTextWhileLoading>
                Đặt lại mật khẩu
            </Button>
        </form>
    </>
);

/* ---------- Bước 4: hoàn tất ---------- */

const DoneStep = ({ vm }: StepProps) => (
    <>
        <AuthHeader
            icon={<StepIcon icon={CheckCircle} />}
            title="Đã đặt lại mật khẩu"
            description="Mật khẩu của bạn đã được cập nhật. Bạn có thể đăng nhập bằng mật khẩu mới."
        />

        <Button size="lg" className="relative z-10" onPress={vm.goToLogin}>
            Về trang đăng nhập
        </Button>
    </>
);

/* ---------- Dùng chung ---------- */

const StepIcon = ({ icon }: { icon: typeof Key01 }) => <FeaturedIcon color="gray" theme="modern" size="xl" icon={icon} />;

const BackToLogin = ({ vm }: StepProps) => (
    <div className="flex justify-center">
        <Button color="link-gray" size="md" iconLeading={ArrowLeft} href={vm.loginLink.href} routerOptions={{ state: vm.loginLink.state }}>
            Quay lại đăng nhập
        </Button>
    </div>
);

const StepDots = ({ current, total }: { current: number; total: number }) => (
    <div role="img" aria-label={`Bước ${current + 1} trên ${total}`} className="flex justify-center gap-4 pb-8 md:pb-12">
        {Array.from({ length: total }, (_, i) => (
            <span key={i} className={cx("size-2.5 rounded-full", i === current ? "bg-brand-solid" : "bg-quaternary")} />
        ))}
    </div>
);
