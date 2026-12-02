/** Khoá cache TanStack Query của feature auth. */
export const authKeys = {
    all: ["auth"] as const,
    /** Thông tin mới nhất của người đang đăng nhập (`GET /auth/me`). */
    me: (userId: string) => [...authKeys.all, "me", userId] as const,
};
