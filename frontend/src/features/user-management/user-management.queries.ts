import type { UserListQuery } from "./models/user.model";

/** Khoá cache TanStack Query của màn quản trị tài khoản. */
export const userKeys = {
    all: ["users"] as const,
    list: (query: UserListQuery) => [...userKeys.all, "list", query] as const,
};
