import { type PropsWithChildren, createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authRepository, sessionRepository } from "../auth.container";
import { type AuthUser, type LoginInput, SessionInvalidError } from "../models/auth.model";
import { assertValidLogin } from "../models/auth.validation";
import { type Permission, hasPermission } from "../models/permission.model";

/** ViewModel toàn cục: người dùng hiện tại và quyền của họ, dùng chung cho mọi màn hình. */
interface AuthSessionViewModel {
    user: AuthUser | null;
    isAuthenticated: boolean;
    can: (permission: Permission) => boolean;
    login: (input: LoginInput) => Promise<AuthUser>;
    logout: () => void;
    /** Cập nhật thông tin người dùng sau khi họ sửa hồ sơ. */
    updateUser: (user: AuthUser) => void;
}

const AuthSessionContext = createContext<AuthSessionViewModel | null>(null);

export const AuthSessionProvider = ({ children }: PropsWithChildren) => {
    // Đọc phiên đồng bộ để F5 không bị "nháy" sang trang login.
    const [user, setUser] = useState<AuthUser | null>(() => sessionRepository.load());
    const userId = user?.id;

    const logout = useCallback(() => {
        sessionRepository.clear();
        setUser(null);
    }, []);

    const updateUser = useCallback((next: AuthUser) => {
        sessionRepository.update(next);
        setUser(next);
    }, []);

    // Mỗi lần mở app, hỏi lại backend: tài khoản có thể đã bị khoá / xoá / đổi vai trò.
    useEffect(() => {
        if (!userId) return;
        let cancelled = false;
        authRepository
            .getCurrentUser(userId)
            .then((fresh) => !cancelled && updateUser(fresh))
            .catch((error) => !cancelled && error instanceof SessionInvalidError && logout());
        return () => {
            cancelled = true;
        };
    }, [userId, updateUser, logout]);

    const login = useCallback(async (input: LoginInput) => {
        assertValidLogin(input);
        const loggedIn = await authRepository.login(input.email.trim(), input.password);
        sessionRepository.save(loggedIn, input.remember);
        setUser(loggedIn);
        return loggedIn;
    }, []);

    const value = useMemo(
        () => ({
            user,
            isAuthenticated: user !== null,
            can: (permission: Permission) => hasPermission(user?.role, permission),
            login,
            logout,
            updateUser,
        }),
        [user, login, logout, updateUser],
    );

    return <AuthSessionContext.Provider value={value}>{children}</AuthSessionContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuthSession = () => {
    const ctx = useContext(AuthSessionContext);
    if (!ctx) throw new Error("useAuthSession must be used within <AuthSessionProvider>");
    return ctx;
};
