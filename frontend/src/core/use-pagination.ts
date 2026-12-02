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
 * Phân trang phía client cho các bảng danh sách (dữ liệu mock đã nằm sẵn trong bộ nhớ).
 * Khi số dòng thay đổi (tìm kiếm, lọc, thêm/xoá) thì quay về trang 1.
 * Khi nối backend có phân trang, viewmodel chỉ cần trả `Pagination` từ API thay cho hook này.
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
