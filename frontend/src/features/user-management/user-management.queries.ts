import type { UserFilter } from "./models/user.model";

/** Khoá cache TanStack Query của màn quản trị tài khoản. */
export const userKeys = {
    all: ["users"] as const,
    list: (filter: UserFilter) => [...userKeys.all, "list", filter] as const,
};
