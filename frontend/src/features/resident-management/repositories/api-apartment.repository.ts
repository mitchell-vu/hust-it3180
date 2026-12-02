import { translateApiError } from "@/core/http/api-error";
import { httpClient } from "@/core/http/http-client";
import { fetchAllPages } from "@/core/http/paginate-all";
import type { Apartment, ResidenceDraft } from "../models/residence.model";

interface ApartmentDto {
    id: string;
    code: string;
    floor: number;
    area: number;
    ownerName: string | null;
    ownerPhone: string | null;
    status: Apartment["status"];
}

/** Model của màn hình giữ mọi trường dạng chuỗi (form chung cho mọi loại hồ sơ); API dùng số và `ownerName`. */
const toApartment = ({ id, code, floor, area, ownerName, ownerPhone, status }: ApartmentDto): Apartment => ({
    id,
    code,
    floor: String(floor),
    area: String(area),
    owner: ownerName ?? "",
    ownerPhone: ownerPhone ?? "",
    status,
});

const toBody = ({ code, floor, area, owner, ownerPhone, status }: ResidenceDraft<"apartments">) => ({
    code,
    floor: Number(floor),
    area: Number(area),
    ownerName: owner,
    ownerPhone,
    status,
});

/** Lỗi theo trường của backend → tên trường trên form. */
const translateApartmentError = translateApiError({}, { ownerName: "owner" });

/**
 * Căn hộ qua API NestJS:
 *   GET    /apartments       → listAll (tải hết các trang)
 *   POST   /apartments       → create
 *   PATCH  /apartments/:id   → update
 *   DELETE /apartments/:id   → remove
 */
export class ApiApartmentRepository {
    async listAll(): Promise<Apartment[]> {
        return (await fetchAllPages<ApartmentDto>("/apartments", { sortBy: "code" })).map(toApartment);
    }

    async create(draft: ResidenceDraft<"apartments">): Promise<Apartment> {
        return toApartment(await httpClient.post<ApartmentDto>("/apartments", toBody(draft)).catch(translateApartmentError));
    }

    async update(id: string, draft: ResidenceDraft<"apartments">): Promise<Apartment> {
        return toApartment(await httpClient.patch<ApartmentDto>(`/apartments/${id}`, toBody(draft)).catch(translateApartmentError));
    }

    async remove(id: string): Promise<void> {
        await httpClient.delete(`/apartments/${id}`).catch(translateApartmentError);
    }
}
