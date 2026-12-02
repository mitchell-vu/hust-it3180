import { type PropsWithChildren, createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { httpClient } from "@/core/http/http-client";
import { tokenStore } from "@/core/http/token-store";
import { queryClient } from "@/core/query/query-client";
import { toast } from "@/core/toast";
import { authRepository, sessionRepository } from "../auth.container";
import { authKeys } from "../auth.queries";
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

/** User lưu sẵn chỉ dùng để hiển thị ngay khi F5; không có token thì coi như chưa đăng nhập. */
const loadCachedUser = () => {
    const cached = sessionRepository.load();
    if (cached && tokenStore.hasSession) return cached;
    sessionRepository.clear();
    return null;
};

export const AuthSessionProvider = ({ children }: PropsWithChildren) => {
    // Đọc phiên đồng bộ để F5 không bị "nháy" sang trang login.
    const [user, setUser] = useState<AuthUser | null>(loadCachedUser);
    const userId = user?.id;

    /** Chỉ xoá phiên phía client (token đã bị backend từ chối). */
    const clearSession = useCallback(() => {
        sessionRepository.clear();
        tokenStore.clear();
        // Bỏ dữ liệu đã cache của người dùng cũ, người đăng nhập sau không thấy được.
        queryClient.clear();
        setUser(null);
    }, []);

    const logout = useCallback(() => {
        void authRepository.logout();
        clearSession();
    }, [clearSession]);

    const updateUser = useCallback((next: AuthUser) => {
        sessionRepository.update(next);
        setUser(next);
    }, []);

    // Refresh token hết hạn / bị thu hồi / tài khoản bị khoá giữa chừng → về trang đăng nhập.
    useEffect(
        () =>
            httpClient.onSessionExpired(() => {
                clearSession();
                toast.add({ type: "warning", title: "Phiên đăng nhập đã hết hạn", description: "Vui lòng đăng nhập lại." });
            }),
        [clearSession],
    );

    // Mỗi lần mở app (F5), hỏi lại backend một lần: tài khoản có thể đã bị khoá / xoá / đổi vai trò.
    // Dùng useQuery thay vì useEffect: StrictMode chạy effect 2 lần ở dev, còn query cùng khoá thì chỉ gọi API một lần.
    useQuery({
        queryKey: authKeys.me(userId ?? ""),
        queryFn: async () => {
            try {
                const fresh = await authRepository.getCurrentUser();
                updateUser(fresh);
                return fresh;
            } catch (error) {
                if (error instanceof SessionInvalidError) clearSession();
                throw error;
            }
        },
        enabled: !!userId,
        // Chỉ cần kiểm tra một lần mỗi lần mở app; các lần sau quyền vẫn được backend kiểm tra ở từng request.
        staleTime: Infinity,
        retry: false,
    });

    const login = useCallback(async (input: LoginInput) => {
        assertValidLogin(input);
        const loggedIn = await authRepository.login(input.email.trim(), input.password, input.remember);
        queryClient.clear();
        // API đăng nhập đã trả về user mới nhất: ghi sẵn vào cache để không gọi lại /auth/me ngay sau đó.
        queryClient.setQueryData(authKeys.me(loggedIn.id), loggedIn);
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
