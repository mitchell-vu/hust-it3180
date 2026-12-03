import { AppError } from "@/core/errors";
import type { UserRole } from "@/features/auth";

export const ACCOUNT_STATUSES = ["active", "locked"] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const STATUS_LABELS: Record<AccountStatus, string> = {
    active: "Đang hoạt động",
    locked: "Đã khoá",
};

/** Tài khoản thành viên BQT, nhìn từ phía quản trị viên. */
export interface UserAccount {
    id: string;
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    status: AccountStatus;
    createdAt: string;
}

/** Luồng 1 trong đề: Admin đăng ký tài khoản cho thành viên BQT. */
export interface CreateUserInput {
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    /** Mật khẩu tạm, thành viên tự đổi sau khi đăng nhập. */
    password: string;
}
export type CreateUserField = keyof CreateUserInput;

/** Admin sửa thông tin một tài khoản. */
export type UpdateUserInput = Omit<CreateUserInput, "password">;
export type UpdateUserField = keyof UpdateUserInput;

export interface UserFilter {
    search: string;
    role: UserRole | "all";
    status: AccountStatus | "all";
}

export const EMPTY_FILTER: UserFilter = { search: "", role: "all", status: "all" };

export type UserSortField = "createdAt" | "name";

/** Điều kiện tải một trang danh sách tài khoản (lọc, sắp xếp và phân trang đều ở backend). */
export interface UserListQuery extends UserFilter {
    sortBy: UserSortField;
    sortOrder: "asc" | "desc";
    page: number;
    pageSize: number;
}

export interface UserPage {
    items: UserAccount[];
    total: number;
    totalPages: number;
}

/* ---------- Lỗi nghiệp vụ ---------- */

export class EmailAlreadyExistsError extends AppError {
    constructor() {
        super("Email này đã được dùng cho một tài khoản khác.");
    }
}

export class LastAdminError extends AppError {
    constructor() {
        super("Hệ thống phải còn ít nhất một quản trị viên đang hoạt động.");
    }
}

export class UserNotFoundError extends AppError {
    constructor() {
        super("Tài khoản không còn tồn tại. Danh sách đã được tải lại.");
    }
}
