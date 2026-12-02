import axios, { type AxiosError, type AxiosRequestConfig, type InternalAxiosRequestConfig } from "axios";
import { DEFAULT_ERROR_MESSAGE } from "@/core/errors";
import { ApiError, NetworkError } from "./api-error";
import { type TokenPair, tokenStore } from "./token-store";

declare module "axios" {
    interface AxiosRequestConfig {
        /** Không gắn access token và không tự refresh (route công khai: đăng nhập, quên mật khẩu…). */
        skipAuth?: boolean;
        /** Đã gọi lại một lần sau khi refresh token, không refresh nữa. */
        retried?: boolean;
    }
}

/** URL gốc của backend API, cấu hình bằng `VITE_API_URL` (xem `frontend/.env.example`). */
export const API_BASE_URL = String(import.meta.env.VITE_API_URL || "http://localhost:3000/api/v1").replace(/\/+$/, "");

const REFRESH_LOCK = "bluemoon.auth.refresh";

/** Instance axios dùng chung: gắn token, tự refresh khi 401, đổi mọi lỗi thành `ApiError` / `NetworkError`. */
export const apiClient = axios.create({ baseURL: API_BASE_URL, timeout: 20_000, headers: { Accept: "application/json" } });

const sessionExpiredListeners = new Set<() => void>();
let refreshing: Promise<boolean> | null = null;

/**
 * Đổi refresh token lấy cặp mới. Refresh token chỉ dùng được một lần (dùng lại → backend thu hồi cả phiên),
 * nên: gộp các request 401 cùng lúc vào một lượt, và khoá giữa các tab (Web Locks) — tab nào vào sau
 * thấy token đã được tab trước đổi thì dùng luôn, không refresh lần hai.
 */
const refreshTokens = (): Promise<boolean> => {
    refreshing ??= (async () => {
        const seen = tokenStore.refreshToken;
        const run = async () => {
            const current = tokenStore.refreshToken;
            if (!current) return false;
            if (current !== seen) return true;
            try {
                const { data } = await apiClient.post<TokenPair>("/auth/refresh", { refreshToken: current }, { skipAuth: true });
                tokenStore.update(data);
                return true;
            } catch {
                return false;
            }
        };
        return navigator.locks ? navigator.locks.request(REFRESH_LOCK, run) : run();
    })().finally(() => {
        refreshing = null;
    });
    return refreshing;
};

const expireSession = () => {
    if (!tokenStore.hasSession) return;
    tokenStore.clear();
    sessionExpiredListeners.forEach((listener) => listener());
};

const toAppError = (error: AxiosError<{ code?: string; message?: string; errors?: Record<string, string> }>) => {
    if (!error.response) return new NetworkError();
    const { status, data } = error.response;
    return new ApiError(data?.message ?? DEFAULT_ERROR_MESSAGE, status, data?.code ?? "UNKNOWN", data?.errors);
};

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const accessToken = config.skipAuth ? null : tokenStore.accessToken;
    if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
    return config;
});

apiClient.interceptors.response.use(undefined, async (error: unknown) => {
    // Lỗi đã được đổi ở lượt gọi lại (sau refresh): chuyển tiếp nguyên.
    if (!axios.isAxiosError(error)) throw error;
    const config = error.config;
    const hadToken = !!config?.headers?.Authorization;

    if (error.response?.status === 401 && config && !config.skipAuth && hadToken) {
        if (!config.retried && (await refreshTokens())) return apiClient({ ...config, retried: true });
        expireSession();
    }
    throw toAppError(error);
});

type QueryValue = string | number | boolean | null | undefined;

/** Bỏ tham số rỗng để `?search=` không gửi chuỗi rỗng lên backend. */
const cleanParams = (query?: Record<string, QueryValue>) =>
    query && Object.fromEntries(Object.entries(query).filter(([, value]) => value !== undefined && value !== null && value !== ""));

/** Lối gọi gọn cho repository: trả thẳng `data`, lỗi luôn là `AppError`. */
export const httpClient = {
    get: async <T>(path: string, query?: Record<string, QueryValue>) => (await apiClient.get<T>(path, { params: cleanParams(query) })).data,
    post: async <T = void>(path: string, body?: unknown, config?: Pick<AxiosRequestConfig, "skipAuth">) => (await apiClient.post<T>(path, body, config)).data,
    patch: async <T>(path: string, body: unknown) => (await apiClient.patch<T>(path, body)).data,
    put: async <T>(path: string, body: unknown) => (await apiClient.put<T>(path, body)).data,
    delete: async (path: string) => {
        await apiClient.delete(path);
    },
    /** Đăng ký nghe sự kiện phiên hết hạn (refresh thất bại). Trả về hàm huỷ đăng ký. */
    onSessionExpired: (listener: () => void) => {
        sessionExpiredListeners.add(listener);
        return () => void sessionExpiredListeners.delete(listener);
    },
};
