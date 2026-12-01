import { RefreshCw01, UserPlus01 } from "@untitledui/icons";
import { AppModal } from "@/components/ui/app-modal";
import { Button } from "@/components/untitledui/base/buttons/button";
import { ButtonUtility } from "@/components/untitledui/base/buttons/button-utility";
import { Input } from "@/components/untitledui/base/input/input";
import type { UserAccount } from "../../models/user.model";
import { useCreateUserViewModel } from "../../viewmodels/use-create-user-view-model";
import { RoleRadioGroup } from "./role-radio-group";

interface CreateUserModalProps {
    isOpen: boolean;
    onClose: () => void;
    onCreated: (user: UserAccount) => void;
}

/** Luồng 1 — Admin đăng ký tài khoản cho thành viên BQT. */
export const CreateUserModal = ({ isOpen, onClose, onCreated }: CreateUserModalProps) => {
    const vm = useCreateUserViewModel(onCreated);

    return (
        <AppModal
            isOpen={isOpen}
            onClose={onClose}
            isBusy={vm.isSubmitting}
            onSubmit={vm.submit}
            size="md"
            icon={UserPlus01}
            title="Tạo tài khoản thành viên"
            description="Thành viên đăng nhập bằng email và mật khẩu tạm dưới đây, sau đó tự đổi mật khẩu."
            footer={
                <>
                    <Button color="secondary" size="md" onPress={onClose} isDisabled={vm.isSubmitting}>
                        Huỷ
                    </Button>
                    <Button type="submit" size="md" isLoading={vm.isSubmitting} showTextWhileLoading>
                        Tạo tài khoản
                    </Button>
                </>
            }
        >
            <Input
                autoFocus
                isRequired
                label="Họ và tên"
                placeholder="VD: Nguyễn Văn An"
                value={vm.values.name}
                onChange={vm.setName}
                isInvalid={!!vm.fieldErrors.name}
                hint={vm.fieldErrors.name}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                    isRequired
                    label="Email đăng nhập"
                    type="email"
                    placeholder="ten@bluemoon.vn"
                    value={vm.values.email}
                    onChange={vm.setEmail}
                    isInvalid={!!vm.fieldErrors.email}
                    hint={vm.fieldErrors.email}
                />
                <Input
                    label="Số điện thoại"
                    type="tel"
                    placeholder="VD: 0901234567"
                    value={vm.values.phone}
                    onChange={vm.setPhone}
                    isInvalid={!!vm.fieldErrors.phone}
                    hint={vm.fieldErrors.phone}
                />
            </div>

            <div className="flex items-start gap-2">
                <Input
                    isRequired
                    label="Mật khẩu tạm"
                    autoComplete="off"
                    className="flex-1"
                    value={vm.values.password}
                    onChange={vm.setPassword}
                    isInvalid={!!vm.fieldErrors.password}
                    hint={vm.fieldErrors.password ?? "Hãy gửi mật khẩu này cho thành viên."}
                />
                <ButtonUtility color="secondary" size="sm" icon={RefreshCw01} tooltip="Tạo mật khẩu khác" onPress={vm.regeneratePassword} className="mt-6.5" />
            </div>

            <RoleRadioGroup value={vm.values.role} onChange={vm.setRole} isDisabled={vm.isSubmitting} />
        </AppModal>
    );
};
