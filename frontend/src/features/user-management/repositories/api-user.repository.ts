import { translateApiError } from "@/core/http/api-error";
import { httpClient } from "@/core/http/http-client";
import type { Paginated } from "@/core/http/paginate-all";
import type { UserRole } from "@/features/auth";
import {
    type AccountStatus,
    type CreateUserInput,
    EmailAlreadyExistsError,
    LastAdminError,
    type UpdateUserInput,
    type UserAccount,
    type UserListQuery,
    UserNotFoundError,
    type UserPage,
} from "../models/user.model";
import type { UserRepository } from "./user.repository";

interface UserDto {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    role: UserRole;
    status: AccountStatus;
    createdAt: string;
}

const toUserAccount = ({ phone, ...user }: UserDto): UserAccount => ({ ...user, phone: phone ?? "" });

/** Lỗi chung của các thao tác trên một tài khoản có sẵn. */
const translateUserError = translateApiError({
    USER_NOT_FOUND: () => new UserNotFoundError(),
    LAST_ADMIN: () => new LastAdminError(),
});

export class ApiUserRepository implements UserRepository {
    /** Lọc (tìm không dấu theo tên/email/SĐT), sắp xếp và phân trang đều ở backend. */
    async list({ search, role, status, ...rest }: UserListQuery): Promise<UserPage> {
        const result = await httpClient.get<Paginated<UserDto>>("/users", {
            ...rest,
            search: search.trim(),
            role: role === "all" ? undefined : role,
            status: status === "all" ? undefined : status,
        });
        return { items: result.items.map(toUserAccount), total: result.total, totalPages: result.totalPages };
    }

    async create({ name, email, phone, role, password }: CreateUserInput): Promise<UserAccount> {
        const user = await httpClient
            .post<UserDto>("/users", { name: name.trim(), email: email.trim(), phone: phone.trim(), role, password })
            .catch(translateApiError({ EMAIL_ALREADY_EXISTS: () => new EmailAlreadyExistsError() }));
        return toUserAccount(user);
    }

    async update(id: string, { name, email, phone, role }: UpdateUserInput): Promise<UserAccount> {
        const user = await httpClient.patch<UserDto>(`/users/${id}`, { name: name.trim(), email: email.trim(), phone: phone.trim(), role }).catch(
            translateApiError({
                EMAIL_ALREADY_EXISTS: () => new EmailAlreadyExistsError(),
                USER_NOT_FOUND: () => new UserNotFoundError(),
                LAST_ADMIN: () => new LastAdminError(),
            }),
        );
        return toUserAccount(user);
    }

    async resetPassword(id: string, password: string): Promise<void> {
        await httpClient.post(`/users/${id}/reset-password`, { password }).catch(translateUserError);
    }

    async updateRole(id: string, role: UserRole): Promise<UserAccount> {
        return toUserAccount(await httpClient.patch<UserDto>(`/users/${id}/role`, { role }).catch(translateUserError));
    }

    async updateStatus(id: string, status: AccountStatus): Promise<UserAccount> {
        return toUserAccount(await httpClient.patch<UserDto>(`/users/${id}/status`, { status }).catch(translateUserError));
    }

    async remove(id: string): Promise<void> {
        await httpClient.delete(`/users/${id}`).catch(translateUserError);
    }
}
