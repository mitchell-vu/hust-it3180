/**
 * Phân quyền theo vai trò (RBAC). Mỗi tài khoản có đúng một vai trò;
 * mỗi vai trò được cấp một tập quyền. Màn hình/route kiểm tra theo quyền, không theo vai trò.
 */

export const USER_ROLES = ["admin", "manager", "accountant"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ROLE_LABELS: Record<UserRole, string> = {
    admin: "Quản trị viên",
    manager: "Quản lý dân cư",
    accountant: "Kế toán",
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
    admin: "Toàn quyền, bao gồm tạo, phân quyền, khoá và xoá tài khoản.",
    manager: "Quản lý căn hộ, hộ khẩu, nhân khẩu, tạm trú / tạm vắng.",
    accountant: "Quản lý khoản thu, thu phí và xem thống kê.",
};

export type Permission =
    /** Quản trị tài khoản thành viên BQT. */
    | "accounts.manage"
    /** Căn hộ, hộ khẩu, nhân khẩu, tạm trú / tạm vắng. */
    | "residents.manage"
    /** Khoản thu và thu phí. */
    | "fees.manage"
    /** Thống kê, báo cáo. */
    | "reports.view";

export const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
    admin: ["accounts.manage", "residents.manage", "fees.manage", "reports.view"],
    manager: ["residents.manage", "reports.view"],
    accountant: ["fees.manage", "reports.view"],
};

export const hasPermission = (role: UserRole | undefined, permission: Permission) => !!role && ROLE_PERMISSIONS[role].includes(permission);
