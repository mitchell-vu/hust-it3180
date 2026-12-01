/** Public API của feature auth — nơi khác trong app chỉ import từ đây. */
export { FORGOT_PASSWORD_PATH, LOGIN_PATH, type AuthRouteState } from "./auth.routes";
export type { AuthUser, UserRole } from "./models/auth.model";
export { AuthSessionProvider, useAuthSession } from "./viewmodels/auth-session";
export { ForgotPasswordView } from "./views/forgot-password-view";
export { LoginView } from "./views/login-view";
export { GuestOnly, RequireAuth } from "./views/route-guards";
