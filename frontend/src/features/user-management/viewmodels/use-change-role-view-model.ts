import { useState } from "react";
import { getErrorMessage } from "@/core/errors";
import { toast } from "@/core/toast";
import type { UserRole } from "@/features/auth";
import type { UserAccount } from "../models/user.model";
import { userRepository } from "../user-management.container";

/** Phân quyền: đổi vai trò của một tài khoản. */
export const useChangeRoleViewModel = (user: UserAccount, onChanged: (user: UserAccount) => void) => {
    const [role, setRole] = useState<UserRole>(user.role);
    const [isSubmitting, setIsSubmitting] = useState(false);

    return {
        role,
        isSubmitting,
        isChanged: role !== user.role,
        setRole,

        submit: async () => {
            setIsSubmitting(true);
            try {
                onChanged(await userRepository.updateRole(user.id, role));
            } catch (error) {
                toast.add({ type: "error", title: "Không cập nhật được vai trò", description: getErrorMessage(error) });
                setIsSubmitting(false);
            }
        },
    };
};
