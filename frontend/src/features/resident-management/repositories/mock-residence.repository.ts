import { AppError } from "@/core/errors";
import { simulateLatency } from "@/mocks/mock-database";
import { createMockResidenceData } from "@/mocks/mock-residence-data";
import { type ResidenceChange, type ResidenceDraft, type ResidenceKind, type ResidenceRecord, type ResidenceSnapshot } from "../models/residence.model";
import {
    assertApartmentRemovable,
    assertHouseholdRemovable,
    assertResidentRemovable,
    validateApartment,
    validateHousehold,
    validateResident,
    validateStay,
} from "../models/residence.validation";
import type { ResidenceRepository } from "./residence.repository";

const STORAGE_KEY = "bluemoon.mock-db.residence";
const validators = { apartments: validateApartment, households: validateHousehold, residents: validateResident, stays: validateStay };
const removalChecks = { apartments: assertApartmentRemovable, households: assertHouseholdRemovable, residents: assertResidentRemovable, stays: undefined };

export class MockResidenceRepository implements ResidenceRepository {
    async list(): Promise<ResidenceSnapshot> {
        await simulateLatency(300);
        return this.read();
    }

    async save<K extends ResidenceKind>(kind: K, draft: ResidenceDraft<K>, id?: string): Promise<ResidenceSnapshot> {
        return this.write(() => {
            const data = this.read();
            const before = data[kind].find((record) => record.id === id);
            if (id && !before) throw new AppError("Hồ sơ không còn tồn tại.");

            const after = { ...draft, id: id ?? crypto.randomUUID() } as ResidenceRecord<K>;
            // Mỗi loại bản ghi dùng bộ quy tắc tương ứng với cùng khóa.
            const validate = validators[kind] as (record: ResidenceRecord<K>, snapshot: ResidenceSnapshot) => void;
            validate(after, data);
            if (before && Object.entries(after).every(([key, value]) => Reflect.get(before, key) === value)) return data;

            const records = before ? data[kind].map((record) => (record.id === id ? after : record)) : [...data[kind], after];
            return this.commit({ ...data, [kind]: records }, { kind, before, after } as ResidenceChange);
        });
    }

    async remove(kind: ResidenceKind, id: string): Promise<ResidenceSnapshot> {
        return this.write(() => {
            const data = this.read();
            const before = data[kind].find((record) => record.id === id);
            if (!before) throw new AppError("Hồ sơ không còn tồn tại.");
            removalChecks[kind]?.(id, data);
            return this.commit({ ...data, [kind]: data[kind].filter((record) => record.id !== id) }, { kind, before } as ResidenceChange);
        });
    }

    private read(): ResidenceSnapshot {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) return createMockResidenceData();
        const data = { stays: [], ...JSON.parse(stored) } as ResidenceSnapshot;
        // Bổ sung trường mới cho dữ liệu lưu từ phiên bản trước.
        return {
            ...data,
            apartments: data.apartments.map((item) => ({
                ...item,
                ownerPhone: item.ownerPhone ?? "",
                status: item.status ?? (item.owner ? "occupied" : "vacant"),
            })),
            residents: data.residents.map((item) => ({ ...item, gender: item.gender ?? "", phone: item.phone ?? "", email: item.email ?? "" })),
            stays: data.stays.map((item) => ({ ...item, guestName: item.guestName ?? "", guestIdentity: item.guestIdentity ?? "" })),
        };
    }

    private write(operation: () => ResidenceSnapshot) {
        return navigator.locks ? navigator.locks.request(STORAGE_KEY, operation) : operation();
    }

    private commit(data: ResidenceSnapshot, change: ResidenceChange): ResidenceSnapshot {
        const snapshot = {
            ...data,
            history: [{ id: crypto.randomUUID(), at: new Date().toISOString(), change }, ...data.history],
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
        return snapshot;
    }
}
