import { CheckCircle, Edit05, Key01, RefreshCw01 } from "@untitledui/icons";
import { PhoneInput } from "@/components/ui/form/phone-input";
import { AppModal } from "@/components/ui/modals/app-modal";
import { Button } from "@/components/untitledui/base/buttons/button";
import { Input } from "@/components/untitledui/base/input/input";
import { ROLE_LABELS } from "@/features/auth";
import type { UserAccount } from "../../models/user.model";
import { useEditUserViewModel } from "../../viewmodels/use-edit-user-view-model";
import { RoleRadioGroup } from "./role-radio-group";

interface EditUserModalProps {
    isOpen: boolean;
    user: UserAccount;
    isSelf: boolean;
    onClose: () => void;
    onSaved: (user: UserAccount) => void;
}

/** Admin sửa thông tin tài khoản và đặt lại mật khẩu tạm cho thành viên khác. */
export const EditUserModal = ({ isOpen, user, isSelf, onClose, onSaved }: EditUserModalProps) => {
    const vm = useEditUserViewModel(user, isSelf, onSaved);
    const busy = vm.isSubmitting || vm.isResetting;

    return (
        <AppModal
            isOpen={isOpen}
            onClose={onClose}
            isBusy={busy}
            onSubmit={vm.submit}
            size="md"
            scrollBody
            icon={Edit05}
            title="Sửa tài khoản"
            description={
                <>
                    Cập nhật thông tin của <span className="font-medium text-secondary">{user.name}</span>.
                </>
            }
            footer={
                <>
                    <Button color="secondary" size="md" onPress={onClose} isDisabled={busy}>
                        Huỷ
                    </Button>
                    <Button type="submit" size="md" isLoading={vm.isSubmitting} showTextWhileLoading isDisabled={!vm.isChanged || vm.isResetting}>
                        Lưu thay đổi
                    </Button>
                </>
            }
        >
            <Input
                isRequired
                label="Họ và tên"
                value={vm.values.name}
                onChange={vm.setName}
                isDisabled={busy}
                isInvalid={!!vm.fieldErrors.name}
                hint={vm.fieldErrors.name}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                    isRequired
                    label="Email đăng nhập"
                    type="email"
                    value={vm.values.email}
                    onChange={vm.setEmail}
                    isDisabled={busy}
                    isInvalid={!!vm.fieldErrors.email}
                    hint={vm.fieldErrors.email}
                />
                <PhoneInput
                    label="Số điện thoại"
                    value={vm.values.phone}
                    onChange={vm.setPhone}
                    isDisabled={busy}
                    isInvalid={!!vm.fieldErrors.phone}
                    hint={vm.fieldErrors.phone}
                />
            </div>

            {vm.canChangeRole ? (
                <RoleRadioGroup value={vm.values.role} onChange={vm.setRole} isDisabled={busy} />
            ) : (
                <p className="text-sm text-tertiary">
                    Vai trò: <span className="font-medium text-secondary">{ROLE_LABELS[user.role]}</span>. Bạn không thể tự đổi vai trò của mình.
                </p>
            )}

            {vm.canResetPassword && (
                <section className="flex flex-col gap-3 rounded-xl bg-secondary p-4 ring-1 ring-secondary ring-inset">
                    <div className="flex flex-col gap-0.5">
                        <h3 className="text-sm font-semibold text-primary">Đặt lại mật khẩu</h3>
                        <p className="text-sm text-tertiary">
                            Dùng khi thành viên quên mật khẩu. Mật khẩu cũ hết hiệu lực và mọi phiên đăng nhập của họ bị đăng xuất.
                        </p>
                    </div>
                    <div className="flex items-start gap-2">
                        <Input
                            aria-label="Mật khẩu tạm mới"
                            autoComplete="off"
                            className="flex-1"
                            value={vm.password}
                            onChange={vm.setPassword}
                            isDisabled={busy}
                            isInvalid={!!vm.passwordError}
                            hint={
                                vm.passwordError ??
                                (vm.resetDone ? "Đã áp dụng. Hãy gửi mật khẩu này cho thành viên." : "Mật khẩu tạm mới, thành viên tự đổi sau khi đăng nhập.")
                            }
                        />
                        <Button
                            type="button"
                            color="secondary"
                            size="md"
                            iconLeading={RefreshCw01}
                            aria-label="Tạo mật khẩu khác"
                            isDisabled={busy}
                            onPress={vm.regeneratePassword}
                        />
                    </div>
                    <Button
                        type="button"
                        color="secondary"
                        size="sm"
                        iconLeading={vm.resetDone ? CheckCircle : Key01}
                        isLoading={vm.isResetting}
                        showTextWhileLoading
                        isDisabled={vm.isSubmitting || vm.resetDone}
                        onPress={vm.resetPassword}
                        className="self-start"
                    >
                        {vm.resetDone ? "Đã đặt lại mật khẩu" : "Đặt lại mật khẩu"}
                    </Button>
                </section>
            )}
        </AppModal>
    );
};
