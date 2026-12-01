import type { UserRole } from "@/features/auth";
import { type AccountRecord, mockDb, simulateLatency } from "@/mocks/mock-database";
import {
    type AccountStatus,
    type CreateUserInput,
    EmailAlreadyExistsError,
    LastAdminError,
    type UserAccount,
    type UserFilter,
    UserNotFoundError,
} from "../models/user.model";
import type { UserRepository } from "./user.repository";

const toUserAccount = ({ id, name, email, phone, role, status, createdAt }: AccountRecord): UserAccount => ({
    id,
    name,
    email,
    phone,
    role,
    status,
    createdAt,
});

/** Bỏ dấu tiếng Việt để tìm "nguyen" cũng ra "Nguyễn". */
const fold = (text: string) =>
    text
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .replace(/đ/g, "d")
        .replace(/Đ/g, "D")
        .toLowerCase();

const findOrThrow = (id: string) => {
    const account = mockDb.accounts.findById(id);
    if (!account) throw new UserNotFoundError();
    return account;
};

/** Quy tắc: không được làm mất quản trị viên đang hoạt động cuối cùng. */
const assertNotLastActiveAdmin = (target: AccountRecord) => {
    if (target.role !== "admin" || target.status !== "active") return;
    const activeAdmins = mockDb.accounts.all().filter((a) => a.role === "admin" && a.status === "active");
    if (activeAdmins.length <= 1) throw new LastAdminError();
};

export class MockUserRepository implements UserRepository {
    async list({ search, role, status }: UserFilter): Promise<UserAccount[]> {
        await simulateLatency(300);
        const keyword = fold(search.trim());
        return mockDb.accounts
            .all()
            .filter((a) => role === "all" || a.role === role)
            .filter((a) => status === "all" || a.status === status)
            .filter((a) => !keyword || [a.name, a.email, a.phone].some((field) => fold(field).includes(keyword)))
            .map(toUserAccount);
    }

    async create({ name, email, phone, role, password }: CreateUserInput): Promise<UserAccount> {
        await simulateLatency();
        if (mockDb.accounts.findByEmail(email)) throw new EmailAlreadyExistsError();
        return toUserAccount(mockDb.accounts.insert({ name: name.trim(), email, phone: phone.trim(), role, password, status: "active" }));
    }

    async updateRole(id: string, role: UserRole): Promise<UserAccount> {
        await simulateLatency();
        const account = findOrThrow(id);
        if (role !== "admin") assertNotLastActiveAdmin(account);
        return toUserAccount(mockDb.accounts.update(id, { role })!);
    }

    async updateStatus(id: string, status: AccountStatus): Promise<UserAccount> {
        await simulateLatency();
        const account = findOrThrow(id);
        if (status === "locked") assertNotLastActiveAdmin(account);
        return toUserAccount(mockDb.accounts.update(id, { status })!);
    }

    async remove(id: string): Promise<void> {
        await simulateLatency();
        assertNotLastActiveAdmin(findOrThrow(id));
        mockDb.accounts.remove(id);
    }
}
