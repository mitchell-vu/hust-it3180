/** Nhập căn hộ (UC-22) và hộ khẩu kèm nhân khẩu (UC-23) từ tệp CSV. */
export type ImportKind = "apartments" | "households";

export interface ImportRow {
    line: number;
    /** Mã căn hoặc mã hộ. */
    key: string;
    label: string;
    errors: string[];
}

export interface ImportResult {
    dryRun: boolean;
    total: number;
    valid: number;
    invalid: number;
    created: number;
    /** Nhập hộ khẩu: số hộ hợp lệ / đã lưu. */
    households?: number;
    rows: ImportRow[];
}

export const IMPORT_DEFINITIONS: Record<ImportKind, { title: string; columns: string; sample: string; rule: string }> = {
    apartments: {
        title: "Nhập căn hộ từ tệp",
        columns: "Mã căn, Tầng, Diện tích, Chủ sở hữu, SĐT chủ sở hữu, Tình trạng (Đang ở / Cho thuê / Để trống)",
        sample: "/samples/can-ho-mau.csv",
        rule: "Mỗi dòng một căn. Căn đang ở hoặc cho thuê phải có chủ sở hữu; mã căn không được trùng.",
    },
    households: {
        title: "Nhập hộ khẩu và nhân khẩu từ tệp",
        columns: "Mã hộ, Mã căn, Họ tên, Ngày sinh (dd/mm/yyyy), Giới tính (Nam / Nữ), CCCD, SĐT, Email, Quan hệ",
        sample: "/samples/ho-khau-mau.csv",
        rule: 'Mỗi dòng một nhân khẩu; các dòng cùng mã hộ thuộc một hộ, đúng một dòng có quan hệ "Chủ hộ". Hộ có dòng lỗi sẽ không được nhập.',
    },
};

export const describeImport = (kind: ImportKind, result: ImportResult) =>
    kind === "households" ? `${result.households ?? 0} hộ khẩu, ${result.valid} nhân khẩu` : `${result.valid} căn hộ`;
