import { AppError } from "@/core/errors";
import type { Apartment, ResidenceDraft, ResidenceKind, ResidenceSnapshot } from "../models/residence.model";
import { assertApartmentRemovable, validateApartment } from "../models/residence.validation";
import type { ApiApartmentRepository } from "./api-apartment.repository";
import { MockResidenceRepository } from "./mock-residence.repository";
import type { ResidenceRepository } from "./residence.repository";

/**
 * Giai đoạn chuyển tiếp: **căn hộ** đi qua API thật, còn hộ khẩu / nhân khẩu / tạm trú vẫn là mock
 * (backend chưa có API). Khi backend có đủ, thay bằng một `ApiResidenceRepository` và xoá file này.
 *
 * Các quy tắc cần cả snapshot (trùng mã, căn còn hộ khẩu thì không xoá…) vẫn kiểm tra ở đây trước khi gọi API,
 * để báo lỗi sớm; backend kiểm tra lại những quy tắc nó biết.
 */
export class HybridResidenceRepository implements ResidenceRepository {
    private apartments: Apartment[] = [];
    private readonly api: ApiApartmentRepository;
    private readonly mock = new MockResidenceRepository(() => this.apartments);

    constructor(api: ApiApartmentRepository) {
        this.api = api;
    }

    async list(): Promise<ResidenceSnapshot> {
        this.apartments = await this.api.listAll();
        return this.mock.list();
    }

    async save<K extends ResidenceKind>(kind: K, draft: ResidenceDraft<K>, id?: string): Promise<ResidenceSnapshot> {
        if (kind !== "apartments") return this.mock.save(kind, draft, id);

        this.apartments = await this.api.listAll();
        const data = this.mock.snapshot();
        const values = draft as ResidenceDraft<"apartments">;
        const before = id ? data.apartments.find((item) => item.id === id) : undefined;
        if (id && !before) throw new AppError("Hồ sơ không còn tồn tại.");

        validateApartment({ ...values, id: id ?? "" }, data);
        if (before && Object.entries(values).every(([key, value]) => Reflect.get(before, key) === value)) return data;

        const after = id ? await this.api.update(id, values) : await this.api.create(values);
        this.apartments = before ? this.apartments.map((item) => (item.id === id ? after : item)) : [...this.apartments, after];
        return this.mock.recordChange({ kind: "apartments", before, after });
    }

    async remove(kind: ResidenceKind, id: string): Promise<ResidenceSnapshot> {
        if (kind !== "apartments") return this.mock.remove(kind, id);

        this.apartments = await this.api.listAll();
        const data = this.mock.snapshot();
        const before = data.apartments.find((item) => item.id === id);
        if (!before) throw new AppError("Hồ sơ không còn tồn tại.");
        assertApartmentRemovable(id, data);

        await this.api.remove(id);
        this.apartments = this.apartments.filter((item) => item.id !== id);
        return this.mock.recordChange({ kind: "apartments", before });
    }
}
