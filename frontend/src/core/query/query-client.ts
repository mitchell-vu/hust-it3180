import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "@/core/http/api-error";

/**
 * Cache dữ liệu server dùng chung cả app (TanStack Query).
 * - Lỗi từ backend (`ApiError`: 4xx/5xx) không thử lại; mất mạng thì thử lại tối đa 2 lần.
 * - Dữ liệu coi là mới trong 30 giây; sau thao tác ghi, ViewModel tự `invalidateQueries` khoá liên quan.
 */
export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            retry: (failureCount, error) => !(error instanceof ApiError) && failureCount < 2,
        },
        mutations: { retry: false },
    },
});
