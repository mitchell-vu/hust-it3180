import { DEFAULT_ERROR_MESSAGE } from "@/core/errors";
import { ApiError, NetworkError } from "./api-error";
import { type TokenPair, tokenStore } from "./token-store";

/** URL gốc của backend API, cấu hình bằng `VITE_API_URL` (xem `frontend/.env.example`). */
export const API_BASE_URL = String(import.meta.env.VITE_API_URL || "http://localhost:3000/api/v1").replace(/\/+$/, "");

type QueryValue = string | number | boolean | null | undefined;

interface RequestOptions {
    query?: Record<string, QueryValue>;
    body?: unknown;
    /** Gửi kèm access token và tự refresh khi hết hạn. Mặc định `true`; route công khai (đăng nhập…) đặt `false`. */
    auth?: boolean;
}

const REFRESH_LOCK = "bluemoon.auth.refresh";

const buildUrl = (path: string, query?: Record<string, QueryValue>) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query ?? {})) {
        if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
    }
    const search = params.toString();
    return `${API_BASE_URL}${path}${search ? `?${search}` : ""}`;
};

const toApiError = async (response: Response): Promise<ApiError> => {
    const body = (await response.json().catch(() => null)) as { code?: string; message?: string; errors?: Record<string, string> } | null;
    return new ApiError(body?.message ?? DEFAULT_ERROR_MESSAGE, response.status, body?.code ?? "UNKNOWN", body?.errors);
};

/**
 * Client gọi API NestJS. Gắn `Authorization: Bearer`, gặp 401 thì refresh token một lần rồi gọi lại;
 * refresh thất bại → xoá token và báo cho `onSessionExpired` (AuthSession đưa về trang đăng nhập).
 */
class HttpClient {
    private refreshing: Promise<boolean> | null = null;
    private readonly sessionExpiredListeners = new Set<() => void>();

    get<T>(path: string, query?: RequestOptions["query"]) {
        return this.request<T>("GET", path, { query });
    }

    post<T = void>(path: string, body?: unknown, options: Omit<RequestOptions, "body"> = {}) {
        return this.request<T>("POST", path, { ...options, body });
    }

    patch<T>(path: string, body: unknown) {
        return this.request<T>("PATCH", path, { body });
    }

    delete(path: string) {
        return this.request<void>("DELETE", path, {});
    }

    /** Đăng ký nghe sự kiện phiên hết hạn. Trả về hàm huỷ đăng ký. */
    onSessionExpired(listener: () => void) {
        this.sessionExpiredListeners.add(listener);
        return () => void this.sessionExpiredListeners.delete(listener);
    }

    private async request<T>(method: string, path: string, { query, body, auth = true }: RequestOptions, isRetry = false): Promise<T> {
        const headers: Record<string, string> = { Accept: "application/json" };
        if (body !== undefined) headers["Content-Type"] = "application/json";
        const accessToken = auth ? tokenStore.accessToken : null;
        if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

        let response: Response;
        try {
            response = await fetch(buildUrl(path, query), { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
        } catch {
            throw new NetworkError();
        }

        if (response.status === 401 && auth && accessToken) {
            if (!isRetry && (await this.refresh())) return this.request<T>(method, path, { query, body, auth }, true);
            this.expireSession();
        }
        if (!response.ok) throw await toApiError(response);
        if (response.status === 204) return undefined as T;
        return (await response.json()) as T;
    }

    /**
     * Đổi refresh token lấy cặp mới. Refresh token chỉ dùng được một lần (dùng lại → backend thu hồi cả phiên),
     * nên: gộp các request 401 cùng lúc vào một lượt, và khoá giữa các tab (Web Locks) — tab nào vào sau
     * thấy token đã được tab trước đổi thì dùng luôn, không refresh lần hai.
     */
    private refresh(): Promise<boolean> {
        this.refreshing ??= (async () => {
            const seen = tokenStore.refreshToken;
            const run = async () => {
                const current = tokenStore.refreshToken;
                if (!current) return false;
                if (current !== seen) return true;
                try {
                    tokenStore.update(await this.request<TokenPair>("POST", "/auth/refresh", { body: { refreshToken: current }, auth: false }));
                    return true;
                } catch {
                    return false;
                }
            };
            return navigator.locks ? navigator.locks.request(REFRESH_LOCK, run) : run();
        })().finally(() => {
            this.refreshing = null;
        });
        return this.refreshing;
    }

    private expireSession() {
        if (!tokenStore.hasSession) return;
        tokenStore.clear();
        this.sessionExpiredListeners.forEach((listener) => listener());
    }
}

export const httpClient = new HttpClient();
