import type { UserRole } from "@/features/auth/models/permission.model";

/**
 * "Database" giả lập backend NestJS, lưu ở localStorage để dữ liệu còn sau khi F5.
 * Chỉ các `Mock*Repository` được import file này. Khi có API thật, xoá cả thư mục `mocks/`.
 */

export type AccountStatus = "active" | "locked";

export interface AccountRecord {
    id: string;
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    status: AccountStatus;
    password: string;
    createdAt: string;
}

const STORAGE_KEY = "bluemoon.mock-db.accounts";

const SEED_ACCOUNTS: AccountRecord[] = [
    {
        id: "u-admin",
        name: "Quản trị viên",
        email: "admin@bluemoon.vn",
        phone: "0901234567",
        role: "admin",
        status: "active",
        password: "Admin@123",
        createdAt: "2025-09-01T08:00:00.000Z",
    },
    {
        id: "u-manager-01",
        name: "Nguyễn Văn Quản",
        email: "quanly@bluemoon.vn",
        phone: "0912345678",
        role: "manager",
        status: "active",
        password: "Manager@123",
        createdAt: "2025-09-15T08:00:00.000Z",
    },
    {
        id: "u-accountant-01",
        name: "Trần Thị Thu",
        email: "ketoan@bluemoon.vn",
        phone: "0987654321",
        role: "accountant",
        status: "active",
        password: "Ketoan@123",
        createdAt: "2025-10-01T08:00:00.000Z",
    },
    {
        id: "u-accountant-02",
        name: "Lê Văn Cũ",
        email: "levancu@bluemoon.vn",
        phone: "",
        role: "accountant",
        status: "locked",
        password: "Levancu@123",
        createdAt: "2025-10-20T08:00:00.000Z",
    },
];

const read = (): AccountRecord[] => {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw) as AccountRecord[];
    } catch {
        /* dữ liệu hỏng → nạp lại seed */
    }
    write(SEED_ACCOUNTS);
    return [...SEED_ACCOUNTS];
};

const write = (accounts: AccountRecord[]) => localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));

const normalizeEmail = (email: string) => email.trim().toLowerCase();

export const mockDb = {
    accounts: {
        all: (): AccountRecord[] => read(),
        findById: (id: string) => read().find((a) => a.id === id),
        findByEmail: (email: string) => read().find((a) => a.email.toLowerCase() === normalizeEmail(email)),

        insert(account: Omit<AccountRecord, "id" | "createdAt">): AccountRecord {
            const record: AccountRecord = { ...account, email: normalizeEmail(account.email), id: crypto.randomUUID(), createdAt: new Date().toISOString() };
            write([...read(), record]);
            return record;
        },

        update(id: string, patch: Partial<Omit<AccountRecord, "id" | "createdAt">>): AccountRecord | undefined {
            let updated: AccountRecord | undefined;
            write(
                read().map((a) => {
                    if (a.id !== id) return a;
                    updated = { ...a, ...patch };
                    return updated;
                }),
            );
            return updated;
        },

        remove(id: string) {
            write(read().filter((a) => a.id !== id));
        },
    },
};

/**
 * Giả lập độ trễ mạng. Muốn xem kỹ trạng thái loading (skeleton…), đặt trong console:
 * `localStorage.setItem("bluemoon.mock.latency", "3000")` rồi tải lại trang; xoá key để về mặc định.
 */
export const simulateLatency = (ms = 400) => {
    const override = Number(localStorage.getItem("bluemoon.mock.latency"));
    return new Promise((resolve) => setTimeout(resolve, override > 0 ? override : ms));
};
