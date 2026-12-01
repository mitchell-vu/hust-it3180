import { Navigate, Outlet, useLocation } from "react-router-dom";
import { type AuthRouteState, LOGIN_PATH } from "../auth.routes";
import { useAuthSession } from "../viewmodels/auth-session";

/** Chặn các route cần đăng nhập. Chưa đăng nhập → về /login, nhớ lại trang đang muốn vào. */
export const RequireAuth = () => {
    const { isAuthenticated } = useAuthSession();
    const location = useLocation();

    if (!isAuthenticated) {
        const state: AuthRouteState = { from: location.pathname + location.search + location.hash };
        return <Navigate to={LOGIN_PATH} replace state={state} />;
    }

    return <Outlet />;
};

/** Chỉ cho khách (chưa đăng nhập) vào, ví dụ /login. Đã đăng nhập → về trang chủ. */
export const GuestOnly = () => {
    const { isAuthenticated } = useAuthSession();

    if (isAuthenticated) return <Navigate to="/" replace />;

    return <Outlet />;
};
