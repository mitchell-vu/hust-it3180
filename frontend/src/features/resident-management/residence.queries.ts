import type { ResidenceKind, ResidenceListQuery } from "./models/residence.model";

/**
 * Khoá cache TanStack Query của cụm dân cư. Mỗi trang / dropdown có khoá riêng theo loại hồ sơ và điều kiện tìm.
 * Ghi bất kỳ hồ sơ nào → invalidate `residenceKeys.all` (nhãn như mã căn, tên chủ hộ nằm ở nhiều loại);
 * TanStack chỉ tải lại các query đang hiển thị, phần còn lại chỉ bị đánh dấu cũ.
 */
export const residenceKeys = {
    all: ["residence"] as const,
    list: (kind: ResidenceKind, query: ResidenceListQuery) => [...residenceKeys.all, "list", kind, query] as const,
    history: (kind: ResidenceKind, id: string) => [...residenceKeys.all, "history", kind, id] as const,
};
