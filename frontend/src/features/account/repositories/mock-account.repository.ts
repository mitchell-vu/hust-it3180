import { AppError } from "@/core/errors";
import { type AccountRecord, mockDb, simulateLatency } from "@/mocks/mock-database";
import { type Profile, type UpdateProfileInput, WrongCurrentPasswordError } from "../models/account.model";
import type { AccountRepository } from "./account.repository";

const toProfile = ({ id, name, email, phone, role, createdAt }: AccountRecord): Profile => ({ id, name, email, phone, role, createdAt });

const findOrThrow = (userId: string) => {
    const account = mockDb.accounts.findById(userId);
    if (!account) throw new AppError("Không tìm thấy tài khoản.");
    return account;
};

export class MockAccountRepository implements AccountRepository {
    async getProfile(userId: string): Promise<Profile> {
        await simulateLatency(200);
        return toProfile(findOrThrow(userId));
    }

    async updateProfile(userId: string, { name, phone }: UpdateProfileInput): Promise<Profile> {
        await simulateLatency();
        findOrThrow(userId);
        return toProfile(mockDb.accounts.update(userId, { name: name.trim(), phone: phone.trim() })!);
    }

    async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
        await simulateLatency();
        if (findOrThrow(userId).password !== currentPassword) throw new WrongCurrentPasswordError();
        mockDb.accounts.update(userId, { password: newPassword });
    }
}
