/** Public API của feature auth — nơi khác trong app chỉ import từ đây. */
export { FORGOT_PASSWORD_PATH, LOGIN_PATH, type AuthRouteState } from "./auth.routes";
export { MIN_PASSWORD_LENGTH, type AuthUser } from "./models/auth.model";
export { newPasswordError } from "./models/auth.validation";
export { ROLE_DESCRIPTIONS, ROLE_LABELS, ROLE_PERMISSIONS, USER_ROLES, hasPermission, type Permission, type UserRole } from "./models/permission.model";
export { AuthSessionProvider, useAuthSession } from "./viewmodels/auth-session";
export { RoleBadge } from "./views/components/role-badge";
export { ForbiddenView } from "./views/forbidden-view";
export { ForgotPasswordView } from "./views/forgot-password-view";
export { LoginView } from "./views/login-view";
export { GuestOnly, RequireAuth, RequirePermission } from "./views/route-guards";
