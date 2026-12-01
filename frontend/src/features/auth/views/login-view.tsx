import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { UntitledLogoMinimal } from "@/components/foundations/logo/untitledui-logo-minimal";
import { REMEMBER_SESSION_DAYS } from "../models/auth.model";
import { useLoginViewModel } from "../viewmodels/use-login-view-model";
import { AuthHeader } from "./components/auth-header";
import { FormAlert } from "./components/form-alert";

export const LoginView = () => {
    const vm = useLoginViewModel();

    return (
        <section className="grid min-h-screen grid-cols-1 bg-primary lg:grid-cols-2">
            <div className="flex flex-col">
                <div className="flex flex-1 justify-center px-4 py-12 md:items-center md:px-8 md:py-24">
                    <div className="flex w-full flex-col gap-8 sm:max-w-90">
                        <AuthHeader
                            icon={<UntitledLogoMinimal className="size-12" />}
                            title="Chào mừng trở lại"
                            description="Vui lòng nhập thông tin tài khoản để đăng nhập."
                        />

                        <form
                            noValidate
                            onSubmit={(e) => {
                                e.preventDefault();
                                vm.submit();
                            }}
                            className="relative z-10 flex flex-col gap-6"
                        >
                            <div className="flex flex-col gap-5">
                                <Input
                                    isRequired
                                    hideRequiredIndicator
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
                                <Input
                                    isRequired
                                    hideRequiredIndicator
                                    label="Mật khẩu"
                                    type="password"
                                    name="password"
                                    autoComplete="current-password"
                                    placeholder="••••••••"
                                    value={vm.password}
                                    onChange={vm.setPassword}
                                    isInvalid={!!vm.fieldErrors.password}
                                    hint={vm.fieldErrors.password}
                                />
                            </div>

                            <div className="flex items-center">
                                <Checkbox
                                    label={`Ghi nhớ trong ${REMEMBER_SESSION_DAYS} ngày`}
                                    name="remember"
                                    isSelected={vm.remember}
                                    onChange={vm.setRemember}
                                />

                                <Button
                                    color="link-color"
                                    size="md"
                                    className="ml-auto"
                                    href={vm.forgotPasswordLink.href}
                                    routerOptions={{ state: vm.forgotPasswordLink.state }}
                                >
                                    Quên mật khẩu
                                </Button>
                            </div>

                            {vm.successMessage && <FormAlert type="success">{vm.successMessage}</FormAlert>}
                            {vm.formError && <FormAlert type="error">{vm.formError}</FormAlert>}

                            <Button type="submit" size="lg" isLoading={vm.isSubmitting} showTextWhileLoading>
                                Đăng nhập
                            </Button>
                        </form>
                    </div>
                </div>
            </div>

            {/* Ảnh bìa bên phải, chỉ hiện trên desktop. */}
            <div className="relative hidden overflow-hidden bg-secondary lg:block">
                <img src="/images/login-cover.jpg" alt="" aria-hidden className="absolute inset-0 size-full object-cover" />
            </div>
        </section>
    );
};
