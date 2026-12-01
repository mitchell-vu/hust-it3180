import { ChevronSelectorVertical, Key01, LogOut01, User01 } from "@untitledui/icons";
import { Button as AriaButton } from "react-aria-components";
import { useNavigate } from "react-router-dom";
import { AvatarLabelGroup } from "@/components/untitledui/base/avatar/avatar-label-group";
import { Dropdown } from "@/components/untitledui/base/dropdown/dropdown";
import { CHANGE_PASSWORD_PATH, PROFILE_PATH } from "@/features/account";
import { LOGIN_PATH, ROLE_LABELS, useAuthSession } from "@/features/auth";
import { getInitials } from "@/utils/format";

/** Thẻ người dùng ở chân sidebar; bấm vào mở menu tài khoản (dùng Dropdown của UntitledUI). */
export const SidebarAccount = () => {
    const { user, logout } = useAuthSession();
    const navigate = useNavigate();

    if (!user) return null;

    return (
        <Dropdown.Root>
            <AriaButton
                aria-label="Mở menu tài khoản"
                className="relative flex w-full cursor-pointer items-center gap-3 rounded-xl p-3 text-left ring-1 ring-secondary outline-focus-ring transition duration-100 ease-linear ring-inset hover:bg-primary_hover focus-visible:outline-2 focus-visible:outline-offset-2"
            >
                <AvatarLabelGroup size="md" initials={getInitials(user.name)} title={user.name} subtitle={ROLE_LABELS[user.role]} />
                <ChevronSelectorVertical className="size-4 shrink-0 text-fg-quaternary" />
            </AriaButton>

            <Dropdown.Popover placement="top" className="w-(--trigger-width)">
                <div className="border-b border-secondary px-4 py-3">
                    <p className="truncate text-sm font-semibold text-primary">{user.name}</p>
                    <p className="truncate text-sm text-tertiary">{user.email}</p>
                </div>
                <Dropdown.Menu
                    onAction={(key) => {
                        if (key === "profile") navigate(PROFILE_PATH);
                        if (key === "password") navigate(CHANGE_PASSWORD_PATH);
                        if (key === "logout") {
                            logout();
                            navigate(LOGIN_PATH, { replace: true });
                        }
                    }}
                >
                    <Dropdown.Item id="profile" icon={User01} label="Thông tin cá nhân" />
                    <Dropdown.Item id="password" icon={Key01} label="Đổi mật khẩu" />
                    <Dropdown.Separator />
                    <Dropdown.Item id="logout" icon={LogOut01} label="Đăng xuất" />
                </Dropdown.Menu>
            </Dropdown.Popover>
        </Dropdown.Root>
    );
};
