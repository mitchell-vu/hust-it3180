import { type PropsWithChildren, createContext, useCallback, useContext, useMemo, useState } from "react";
import { authRepository, sessionRepository } from "../auth.container";
import type { AuthUser, LoginInput } from "../models/auth.model";
import { assertValidLogin } from "../models/auth.validation";

/** ViewModel toàn cục: người dùng hiện tại, dùng chung cho mọi màn hình. */
interface AuthSessionViewModel {
    user: AuthUser | null;
    isAuthenticated: boolean;
    login: (input: LoginInput) => Promise<AuthUser>;
    logout: () => void;
}

const AuthSessionContext = createContext<AuthSessionViewModel | null>(null);

export const AuthSessionProvider = ({ children }: PropsWithChildren) => {
    // Đọc phiên đồng bộ để F5 không bị "nháy" sang trang login.
    const [user, setUser] = useState<AuthUser | null>(() => sessionRepository.load());

    const login = useCallback(async (input: LoginInput) => {
        assertValidLogin(input);
        const loggedIn = await authRepository.login(input.email.trim(), input.password);
        sessionRepository.save(loggedIn, input.remember);
        setUser(loggedIn);
        return loggedIn;
    }, []);

    const logout = useCallback(() => {
        sessionRepository.clear();
        setUser(null);
    }, []);

    const value = useMemo(() => ({ user, isAuthenticated: user !== null, login, logout }), [user, login, logout]);

    return <AuthSessionContext.Provider value={value}>{children}</AuthSessionContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuthSession = () => {
    const ctx = useContext(AuthSessionContext);
    if (!ctx) throw new Error("useAuthSession must be used within <AuthSessionProvider>");
    return ctx;
};
