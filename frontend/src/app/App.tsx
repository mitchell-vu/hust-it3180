import { Navigate, Route, Routes } from "react-router-dom";
import { AccountSettingsView, CHANGE_PASSWORD_PATH, PROFILE_PATH } from "@/features/account";
import { FORGOT_PASSWORD_PATH, ForgotPasswordView, GuestOnly, LOGIN_PATH, LoginView, RequireAuth, RequirePermission, useAuthSession } from "@/features/auth";
import { COLLECTIONS_PATH, CollectionsView, FEES_PATH, FeesView, NOTICES_PATH, NoticesView, REPORTS_PATH, ReportsView } from "@/features/billing";
import {
    APARTMENTS_PATH,
    ApartmentsView,
    HOUSEHOLDS_PATH,
    HouseholdsView,
    RESIDENCY_PATH,
    RESIDENTS_PATH,
    ResidencyView,
    ResidentsView,
    VEHICLES_PATH,
    VehiclesView,
} from "@/features/resident-management";
import { USER_MANAGEMENT_PATH, UserManagementView } from "@/features/user-management";
import { AppLayout } from "./app-layout";
import { getVisibleNavGroups } from "./navigation";

const DefaultPageRedirect = () => {
    const { can } = useAuthSession();
    const firstPage = getVisibleNavGroups(can)[0]?.items[0]?.href;
    return <Navigate to={firstPage ?? PROFILE_PATH} replace />;
};

const App = () => (
    <Routes>
        <Route element={<GuestOnly />}>
            <Route path={LOGIN_PATH} element={<LoginView />} />
            <Route path={FORGOT_PASSWORD_PATH} element={<ForgotPasswordView />} />
        </Route>

        <Route element={<RequireAuth />}>
            <Route element={<AppLayout />}>
                <Route index element={<DefaultPageRedirect />} />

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
                    <Route path={VEHICLES_PATH} element={<VehiclesView />} />
                </Route>

                <Route element={<RequirePermission permission="fees.manage" />}>
                    <Route path={FEES_PATH} element={<FeesView />} />
                    <Route path={COLLECTIONS_PATH} element={<CollectionsView />} />
                    <Route path={NOTICES_PATH} element={<NoticesView />} />
                </Route>

                <Route element={<RequirePermission permission="reports.view" />}>
                    <Route path={REPORTS_PATH} element={<ReportsView />} />
                </Route>
            </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
);

export default App;
