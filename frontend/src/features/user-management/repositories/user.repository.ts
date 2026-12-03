import type { UserRole } from "@/features/auth";
import type { AccountStatus, CreateUserInput, UpdateUserInput, UserAccount, UserListQuery, UserPage } from "../models/user.model";

/**
 * Quản trị tài khoản (chỉ Admin). Endpoint backend:
 *   GET    /users?search=&role=&status=&sortBy=&sortOrder=&page=&pageSize=  → list (một trang)
 *   POST   /users                         → create
 *   PATCH  /users/:id                     → update (họ tên, email, SĐT, vai trò)
 *   POST   /users/:id/reset-password      → resetPassword
 *   PATCH  /users/:id/role                → updateRole
 *   PATCH  /users/:id/status              → updateStatus
 *   DELETE /users/:id                     → remove
 */
export interface UserRepository {
    list(query: UserListQuery): Promise<UserPage>;
    /** @throws EmailAlreadyExistsError */
    create(input: CreateUserInput): Promise<UserAccount>;
    /** @throws EmailAlreadyExistsError | LastAdminError | UserNotFoundError */
    update(id: string, input: UpdateUserInput): Promise<UserAccount>;
    /** Đặt mật khẩu tạm mới, đăng xuất mọi phiên của tài khoản. @throws UserNotFoundError */
    resetPassword(id: string, password: string): Promise<void>;
    /** @throws LastAdminError | UserNotFoundError */
    updateRole(id: string, role: UserRole): Promise<UserAccount>;
    /** @throws LastAdminError | UserNotFoundError */
    updateStatus(id: string, status: AccountStatus): Promise<UserAccount>;
    /** @throws LastAdminError | UserNotFoundError */
    remove(id: string): Promise<void>;
}
