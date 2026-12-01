import { type AuthUser, REMEMBER_SESSION_DAYS } from "../models/auth.model";

/** Nơi lưu phiên đăng nhập phía client. */
export interface SessionRepository {
    load(): AuthUser | null;
    save(user: AuthUser, remember: boolean): void;
    /** Cập nhật thông tin người dùng trong phiên hiện tại, giữ nguyên nơi lưu và hạn dùng. */
    update(user: AuthUser): void;
    clear(): void;
}

interface StoredSession {
    user: AuthUser;
    /** Thời điểm hết hạn (ms). `null` = phiên trình duyệt. */
    expiresAt: number | null;
}

const STORAGE_KEY = "bluemoon.auth.session";
const REMEMBER_DURATION_MS = REMEMBER_SESSION_DAYS * 24 * 60 * 60 * 1000;

/**
 * Ghi nhớ → localStorage kèm hạn dùng.
 * Không ghi nhớ → sessionStorage, tự mất khi đóng trình duyệt.
 */
export class BrowserSessionRepository implements SessionRepository {
    load(): AuthUser | null {
        const raw = localStorage.getItem(STORAGE_KEY) ?? sessionStorage.getItem(STORAGE_KEY);
        if (!raw) return null;

        try {
            const session = JSON.parse(raw) as StoredSession;
            if (session.expiresAt !== null && session.expiresAt < Date.now()) {
                this.clear();
                return null;
            }
            return session.user;
        } catch {
            this.clear();
            return null;
        }
    }

    save(user: AuthUser, remember: boolean): void {
        this.clear();
        const session: StoredSession = { user, expiresAt: remember ? Date.now() + REMEMBER_DURATION_MS : null };
        (remember ? localStorage : sessionStorage).setItem(STORAGE_KEY, JSON.stringify(session));
    }

    update(user: AuthUser): void {
        for (const storage of [localStorage, sessionStorage]) {
            const raw = storage.getItem(STORAGE_KEY);
            if (!raw) continue;
            try {
                const session = JSON.parse(raw) as StoredSession;
                storage.setItem(STORAGE_KEY, JSON.stringify({ ...session, user } satisfies StoredSession));
            } catch {
                /* phiên hỏng sẽ bị load() xoá */
            }
        }
    }

    clear(): void {
        localStorage.removeItem(STORAGE_KEY);
        sessionStorage.removeItem(STORAGE_KEY);
    }
}
