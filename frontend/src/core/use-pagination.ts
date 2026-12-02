import { useState } from "react";

export const PAGE_SIZES = [10, 25, 50, 100] as const;

export interface Pagination {
    page: number;
    totalPages: number;
    pageSize: number;
    totalItems: number;
    setPage: (page: number) => void;
    setPageSize: (size: number) => void;
}

/**
 * Phân trang phía client cho danh sách đã nằm sẵn trong bộ nhớ (danh sách nhỏ, API không phân trang).
 * Khi số dòng thay đổi (tìm kiếm, lọc, thêm/xoá) thì quay về trang 1.
 * Danh sách lớn dùng `useServerPagination`: API chỉ trả đúng trang đang xem.
 */
export const usePagination = <T>(items: T[], initialPageSize = 10) => {
    const [state, setState] = useState({ page: 1, pageSize: initialPageSize, count: items.length });

    // Đổi state trong lúc render theo mẫu "adjusting state when a prop changes" của React.
    let { page } = state;
    if (state.count !== items.length) {
        page = 1;
        setState({ ...state, page, count: items.length });
    }

    const totalPages = Math.max(1, Math.ceil(items.length / state.pageSize));
    const current = Math.min(page, totalPages);
    const start = (current - 1) * state.pageSize;

    const pagination: Pagination = {
        page: current,
        totalPages,
        pageSize: state.pageSize,
        totalItems: items.length,
        setPage: (next) => setState((prev) => ({ ...prev, page: Math.min(Math.max(1, Math.trunc(next) || 1), totalPages) })),
        setPageSize: (size) => setState((prev) => ({ ...prev, pageSize: size, page: 1 })),
    };

    return { items: items.slice(start, start + state.pageSize), pagination };
};

/**
 * Phân trang phía server: viewmodel giữ trang / cỡ trang để đưa vào query, tổng số trang lấy từ response.
 * Gọi `reset()` khi đổi điều kiện tìm / lọc để quay về trang 1.
 */
export const useServerPagination = (initialPageSize = 10) => {
    const [state, setState] = useState({ page: 1, pageSize: initialPageSize });

    const toPagination = (result: { total: number; totalPages: number } | undefined): Pagination => {
        const totalPages = Math.max(1, result?.totalPages ?? 1);
        // Xoá dòng cuối của trang cuối thì lùi về trang trước (mẫu "adjusting state while rendering" của React).
        if (result && state.page > totalPages) setState((prev) => ({ ...prev, page: totalPages }));
        return {
            page: Math.min(state.page, totalPages),
            totalPages,
            pageSize: state.pageSize,
            totalItems: result?.total ?? 0,
            setPage: (next) => setState((prev) => ({ ...prev, page: Math.min(Math.max(1, Math.trunc(next) || 1), totalPages) })),
            setPageSize: (size) => setState({ page: 1, pageSize: size }),
        };
    };

    return { page: state.page, pageSize: state.pageSize, reset: () => setState((prev) => ({ ...prev, page: 1 })), toPagination };
};
