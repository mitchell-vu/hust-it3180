/** Cặp token backend trả về khi đăng nhập / refresh / đổi mật khẩu. */
export interface TokenPair {
    accessToken: string;
    refreshToken: string;
    /** Số giây đến khi access token hết hạn. */
    expiresIn: number;
}

interface StoredTokens {
    accessToken: string;
    refreshToken: string;
}

const STORAGE_KEY = "bluemoon.auth.tokens";

/**
 * Nơi giữ token phía trình duyệt.
 * Ghi nhớ → localStorage (dùng chung mọi tab, còn sau khi đóng trình duyệt).
 * Không ghi nhớ → sessionStorage (mất khi đóng tab). Hạn thật của phiên do backend quyết định.
 * Luôn đọc lại từ storage để thấy token mà tab khác vừa refresh.
 */
class TokenStore {
    get accessToken(): string | null {
        return this.read()?.tokens.accessToken ?? null;
    }

    get refreshToken(): string | null {
        return this.read()?.tokens.refreshToken ?? null;
    }

    get hasSession(): boolean {
        return this.read() !== null;
    }

    save({ accessToken, refreshToken }: TokenPair, remember: boolean): void {
        this.clear();
        (remember ? localStorage : sessionStorage).setItem(STORAGE_KEY, JSON.stringify({ accessToken, refreshToken } satisfies StoredTokens));
    }

    /** Thay token mới (sau refresh / đổi mật khẩu) vào đúng nơi đang lưu; đã đăng xuất thì bỏ qua. */
    update({ accessToken, refreshToken }: TokenPair): void {
        const current = this.read();
        current?.storage.setItem(STORAGE_KEY, JSON.stringify({ accessToken, refreshToken } satisfies StoredTokens));
    }

    clear(): void {
        localStorage.removeItem(STORAGE_KEY);
        sessionStorage.removeItem(STORAGE_KEY);
    }

    private read(): { storage: Storage; tokens: StoredTokens } | null {
        for (const storage of [sessionStorage, localStorage]) {
            const raw = storage.getItem(STORAGE_KEY);
            if (!raw) continue;
            try {
                const tokens = JSON.parse(raw) as StoredTokens;
                if (tokens.accessToken && tokens.refreshToken) return { storage, tokens };
            } catch {
                /* dữ liệu hỏng: coi như chưa đăng nhập */
            }
            storage.removeItem(STORAGE_KEY);
        }
        return null;
    }
}

export const tokenStore = new TokenStore();
