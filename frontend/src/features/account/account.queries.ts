/** Khoá cache TanStack Query của "Tài khoản của tôi". */
export const accountKeys = {
    all: ["account"] as const,
    profile: () => [...accountKeys.all, "profile"] as const,
};
