import { Navigate, Route, Routes } from "react-router-dom";
import { AccountSettingsView, CHANGE_PASSWORD_PATH, PROFILE_PATH } from "@/features/account";
import { FORGOT_PASSWORD_PATH, ForgotPasswordView, GuestOnly, LOGIN_PATH, LoginView, RequireAuth, RequirePermission } from "@/features/auth";
import { COLLECTIONS_PATH, CollectionsView, FEES_PATH, FeesView } from "@/features/billing";
import {
    APARTMENTS_PATH,
    ApartmentsView,
    HOUSEHOLDS_PATH,
    HouseholdsView,
    RESIDENCY_PATH,
    RESIDENTS_PATH,
    ResidencyView,
    ResidentsView,
} from "@/features/resident-management";
import { USER_MANAGEMENT_PATH, UserManagementView } from "@/features/user-management";
import { ComingSoonPage } from "@/pages/coming-soon-page";
import { HomePage } from "@/pages/home-page";
import { AppLayout } from "./app-layout";
import { PLACEHOLDER_ITEMS } from "./navigation";

const App = () => (
    <Routes>
        <Route element={<GuestOnly />}>
            <Route path={LOGIN_PATH} element={<LoginView />} />
            <Route path={FORGOT_PASSWORD_PATH} element={<ForgotPasswordView />} />
        </Route>

        <Route element={<RequireAuth />}>
            <Route element={<AppLayout />}>
                <Route index element={<HomePage />} />

                {/* Tài khoản của tôi — mọi người dùng */}
                <Route path={PROFILE_PATH} element={<AccountSettingsView />} />
                <Route path={CHANGE_PASSWORD_PATH} element={<AccountSettingsView />} />

                {/* Quản trị tài khoản — chỉ Admin */}
                <Route element={<RequirePermission permission="accounts.manage" />}>
                    <Route path={USER_MANAGEMENT_PATH} element={<UserManagementView />} />
                </Route>

                <Route element={<RequirePermission permission="residents.manage" />}>
                    <Route path={APARTMENTS_PATH} element={<ApartmentsView />} />
                    <Route path={HOUSEHOLDS_PATH} element={<HouseholdsView />} />
                    <Route path={RESIDENCY_PATH} element={<ResidencyView />} />
                    <Route path={RESIDENTS_PATH} element={<ResidentsView />} />
                </Route>

                <Route element={<RequirePermission permission="fees.manage" />}>
                    <Route path={FEES_PATH} element={<FeesView />} />
                    <Route path={COLLECTIONS_PATH} element={<CollectionsView />} />
                </Route>

                {/* Các chức năng V1 chưa làm, vẫn chặn theo quyền */}
                {PLACEHOLDER_ITEMS.map((item) => (
                    <Route key={item.href} element={item.permission ? <RequirePermission permission={item.permission} /> : undefined}>
                        <Route path={item.href} element={<ComingSoonPage title={item.label} description={item.description} />} />
                    </Route>
                ))}
            </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
);

export default App;
