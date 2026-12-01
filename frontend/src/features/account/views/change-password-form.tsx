import { FormSection } from "@/components/ui/form/form-section";
import { Button } from "@/components/untitledui/base/buttons/button";
import { Input } from "@/components/untitledui/base/input/input";
import { useChangePasswordViewModel } from "../viewmodels/use-change-password-view-model";

export const ChangePasswordForm = () => {
    const vm = useChangePasswordViewModel();

    return (
        <form
            noValidate
            onSubmit={(e) => {
                e.preventDefault();
                vm.submit();
            }}
            className="flex flex-col"
        >
            {/* Trường ẩn giúp trình quản lý mật khẩu biết đang đổi mật khẩu cho tài khoản nào. */}
            <input type="email" name="username" autoComplete="username" value={vm.username} readOnly hidden aria-hidden tabIndex={-1} />

            <FormSection title="Mật khẩu hiện tại">
                <Input
                    aria-label="Mật khẩu hiện tại"
                    type="password"
                    name="current-password"
                    autoComplete="current-password"
                    value={vm.values.currentPassword}
                    onChange={vm.setCurrentPassword}
                    isInvalid={!!vm.fieldErrors.currentPassword}
                    hint={vm.fieldErrors.currentPassword}
                />
            </FormSection>

            <FormSection title="Mật khẩu mới" description={`Ít nhất ${vm.minPasswordLength} ký tự, khác mật khẩu hiện tại.`}>
                <Input
                    aria-label="Mật khẩu mới"
                    type="password"
                    name="new-password"
                    autoComplete="new-password"
                    value={vm.values.newPassword}
                    onChange={vm.setNewPassword}
                    isInvalid={!!vm.fieldErrors.newPassword}
                    hint={vm.fieldErrors.newPassword}
                />
            </FormSection>

            <FormSection title="Xác nhận mật khẩu mới">
                <Input
                    aria-label="Xác nhận mật khẩu mới"
                    type="password"
                    name="confirm-password"
                    autoComplete="new-password"
                    value={vm.values.confirmPassword}
                    onChange={vm.setConfirmPassword}
                    isInvalid={!!vm.fieldErrors.confirmPassword}
                    hint={vm.fieldErrors.confirmPassword}
                />
            </FormSection>

            <div className="flex flex-col gap-4 pt-5">
                <div className="flex justify-end">
                    <Button type="submit" size="md" isLoading={vm.isSubmitting} showTextWhileLoading>
                        Đổi mật khẩu
                    </Button>
                </div>
            </div>
        </form>
    );
};
