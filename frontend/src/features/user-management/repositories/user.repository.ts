import type { UserRole } from "@/features/auth";
import type { AccountStatus, CreateUserInput, UserAccount, UserFilter } from "../models/user.model";

/**
 * Quản trị tài khoản (chỉ Admin). Endpoint backend dự kiến:
 *   GET    /users?search=&role=&status=  → list
 *   POST   /users                         → create
 *   PATCH  /users/:id/role                → updateRole
 *   PATCH  /users/:id/status              → updateStatus
 *   DELETE /users/:id                     → remove
 */
export interface UserRepository {
    list(filter: UserFilter): Promise<UserAccount[]>;
    /** @throws EmailAlreadyExistsError */
    create(input: CreateUserInput): Promise<UserAccount>;
    /** @throws LastAdminError | UserNotFoundError */
    updateRole(id: string, role: UserRole): Promise<UserAccount>;
    /** @throws LastAdminError | UserNotFoundError */
    updateStatus(id: string, status: AccountStatus): Promise<UserAccount>;
    /** @throws LastAdminError | UserNotFoundError */
    remove(id: string): Promise<void>;
}
