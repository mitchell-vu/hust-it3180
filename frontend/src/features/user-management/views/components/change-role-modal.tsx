import { ShieldTick } from "@untitledui/icons";
import { AppModal } from "@/components/ui/modals/app-modal";
import { Button } from "@/components/untitledui/base/buttons/button";
import type { UserAccount } from "../../models/user.model";
import { useChangeRoleViewModel } from "../../viewmodels/use-change-role-view-model";
import { RoleRadioGroup } from "./role-radio-group";

interface ChangeRoleModalProps {
    isOpen: boolean;
    user: UserAccount;
    onClose: () => void;
    onChanged: (user: UserAccount) => void;
}

export const ChangeRoleModal = ({ isOpen, user, onClose, onChanged }: ChangeRoleModalProps) => {
    const vm = useChangeRoleViewModel(user, onChanged);

    return (
        <AppModal
            isOpen={isOpen}
            onClose={onClose}
            isBusy={vm.isSubmitting}
            onSubmit={vm.submit}
            size="md"
            icon={ShieldTick}
            title="Phân quyền tài khoản"
            description={
                <>
                    Chọn vai trò cho <span className="font-medium text-secondary">{user.name}</span>. Thay đổi có hiệu lực từ lần mở ứng dụng tiếp theo của họ.
                </>
            }
            footer={
                <>
                    <Button color="secondary" size="md" onPress={onClose} isDisabled={vm.isSubmitting}>
                        Huỷ
                    </Button>
                    <Button type="submit" size="md" isLoading={vm.isSubmitting} showTextWhileLoading isDisabled={!vm.isChanged}>
                        Lưu vai trò
                    </Button>
                </>
            }
        >
            <RoleRadioGroup value={vm.role} onChange={vm.setRole} isDisabled={vm.isSubmitting} />
        </AppModal>
    );
};
