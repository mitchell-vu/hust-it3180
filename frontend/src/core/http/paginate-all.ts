import { httpClient } from "./http-client";

export interface Paginated<T> {
    items: T[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
}

const MAX_PAGE_SIZE = 100;

/** Tải hết mọi trang của một danh sách có phân trang (màn hình đang lọc / phân trang phía client). */
export const fetchAllPages = async <T>(path: string, query: Record<string, string | number | undefined> = {}): Promise<T[]> => {
    const items: T[] = [];
    for (let page = 1; ; page++) {
        const result = await httpClient.get<Paginated<T>>(path, { ...query, page, pageSize: MAX_PAGE_SIZE });
        items.push(...result.items);
        if (page >= result.totalPages) return items;
    }
};
