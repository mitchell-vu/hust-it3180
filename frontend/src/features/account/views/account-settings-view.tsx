import { useLocation } from "react-router-dom";
import { PageContainer, PageHeader } from "@/components/ui/page-header";
import { TabList, Tabs } from "@/components/untitledui/application/tabs/tabs";
import { CHANGE_PASSWORD_PATH, PROFILE_PATH } from "../account.routes";
import { ChangePasswordForm } from "./change-password-form";
import { ProfileForm } from "./profile-form";

const TABS = [
    { id: PROFILE_PATH, label: "Thông tin cá nhân", href: PROFILE_PATH },
    { id: CHANGE_PASSWORD_PATH, label: "Đổi mật khẩu", href: CHANGE_PASSWORD_PATH },
];

/** Trang "Tài khoản của tôi": hai tab gắn với URL để mở thẳng từ menu tài khoản. */
export const AccountSettingsView = () => {
    const { pathname } = useLocation();

    return (
        <PageContainer>
            <PageHeader title="Tài khoản của tôi" description="Quản lý thông tin cá nhân và mật khẩu đăng nhập." />

            <Tabs selectedKey={pathname}>
                <TabList type="underline" size="sm" items={TABS} className="overflow-x-auto" />
            </Tabs>

            {pathname === CHANGE_PASSWORD_PATH ? <ChangePasswordForm /> : <ProfileForm />}
        </PageContainer>
    );
};
