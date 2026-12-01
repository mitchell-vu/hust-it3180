import { Navigate, Route, Routes } from "react-router-dom";
import { FORGOT_PASSWORD_PATH, ForgotPasswordView, GuestOnly, LOGIN_PATH, LoginView, RequireAuth } from "@/features/auth";
import { HomePage } from "@/pages/home-page";
import { AppLayout } from "./app-layout";

const App = () => (
    <Routes>
        <Route element={<GuestOnly />}>
            <Route path={LOGIN_PATH} element={<LoginView />} />
            <Route path={FORGOT_PASSWORD_PATH} element={<ForgotPasswordView />} />
        </Route>

        <Route element={<RequireAuth />}>
            <Route element={<AppLayout />}>
                <Route index element={<HomePage />} />
            </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
);

export default App;
