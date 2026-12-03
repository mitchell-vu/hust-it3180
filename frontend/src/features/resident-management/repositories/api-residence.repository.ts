import { translateApiError } from "@/core/http/api-error";
import { httpClient } from "@/core/http/http-client";
import { type Paginated, fetchAllPages } from "@/core/http/paginate-all";
import type { ImportKind, ImportResult } from "../models/residence-import.model";
import type {
    Apartment,
    Household,
    ResidenceChange,
    ResidenceDraft,
    ResidenceHistoryEntry,
    ResidenceKind,
    ResidenceListQuery,
    ResidencePage,
    ResidenceRecord,
    Resident,
    Stay,
    Vehicle,
} from "../models/residence.model";
import type { ResidenceRepository } from "./residence.repository";

/* ---------- Dạng dữ liệu của API ---------- */

interface ApartmentDto {
    id: string;
    code: string;
    floor: number;
    area: number;
    ownerName: string | null;
    ownerPhone: string | null;
    status: Apartment["status"];
}

interface HouseholdDto {
    id: string;
    code: string;
    apartmentId: string;
    apartmentCode: string;
    headId: string | null;
    headName: string | null;
    memberCount: number;
}

interface ResidentDto {
    id: string;
    name: string;
    birthDate: string;
    gender: "male" | "female";
    identity: string | null;
    phone: string | null;
    email: string | null;
    householdId: string;
    householdCode: string;
    relationship: string | null;
    status: Resident["status"];
    isHead: boolean;
}

interface StayDto {
    id: string;
    type: Stay["type"];
    residentId: string | null;
    residentName: string | null;
    guestName: string | null;
    guestIdentity: string | null;
    startDate: string;
    endDate: string;
    address: string;
    reason: string | null;
}

interface VehicleDto {
    id: string;
    plate: string;
    type: Vehicle["type"];
    apartmentId: string;
    apartmentCode: string;
    ownerName: string | null;
    startDate: string;
    endDate: string | null;
    active: boolean;
}

interface ResidenceChangeDto {
    id: string;
    kind: ResidenceKind;
    before: Record<string, unknown> | null;
    after: Record<string, unknown> | null;
    at: string;
    actorName: string | null;
}

/* ---------- API ↔ model của màn hình ---------- */
// Model màn hình giữ mọi trường dạng chuỗi ("" = trống) vì form dùng chung cho mọi loại hồ sơ;
// API dùng số, null và tên trường riêng. Chuyển đổi tập trung ở đây.

const text = (value: string | null | undefined) => value ?? "";

const toApartment = ({ id, code, floor, area, ownerName, ownerPhone, status }: ApartmentDto): Apartment => ({
    id,
    code,
    floor: String(floor),
    area: String(area),
    owner: text(ownerName),
    ownerPhone: text(ownerPhone),
    status,
});

const toHousehold = (dto: HouseholdDto): Household => ({
    id: dto.id,
    code: dto.code,
    apartmentId: dto.apartmentId,
    headId: text(dto.headId),
    apartmentCode: text(dto.apartmentCode),
    headName: text(dto.headName),
    memberCount: dto.memberCount ?? 0,
});

const toResident = (dto: ResidentDto): Resident => ({
    id: dto.id,
    name: dto.name,
    birthDate: dto.birthDate,
    gender: dto.gender,
    identity: text(dto.identity),
    phone: text(dto.phone),
    email: text(dto.email),
    householdId: dto.householdId,
    relationship: text(dto.relationship),
    status: dto.status,
    householdCode: text(dto.householdCode),
    isHead: dto.isHead ?? false,
});

const toStay = (dto: StayDto): Stay => ({
    id: dto.id,
    type: dto.type,
    residentId: text(dto.residentId),
    guestName: text(dto.guestName),
    guestIdentity: text(dto.guestIdentity),
    start: dto.startDate,
    end: dto.endDate,
    address: dto.address,
    reason: text(dto.reason),
    residentName: text(dto.residentName),
});

const toVehicle = (dto: VehicleDto): Vehicle => ({
    id: dto.id,
    plate: dto.plate,
    type: dto.type,
    apartmentId: dto.apartmentId,
    owner: text(dto.ownerName),
    start: dto.startDate,
    end: text(dto.endDate),
    apartmentCode: text(dto.apartmentCode),
    active: dto.active ?? false,
});

/** Mỗi loại hồ sơ: đường dẫn API, đổi DTO → model, model → body, và tên trường lỗi API → trường form. */
const resources = {
    apartments: {
        path: "/apartments",
        query: { sortBy: "code" },
        toRecord: toApartment,
        toBody: ({ code, floor, area, owner, ownerPhone, status }: ResidenceDraft<"apartments">) => ({
            code,
            floor: Number(floor),
            area: Number(area),
            ownerName: owner,
            ownerPhone,
            status,
        }),
        fields: { ownerName: "owner" },
    },
    households: {
        path: "/households",
        query: {},
        toRecord: toHousehold,
        // Hộ mới chưa có thành viên nên backend không nhận chủ hộ lúc tạo.
        toBody: ({ code, apartmentId, headId }: ResidenceDraft<"households">, isNew: boolean) =>
            isNew ? { code, apartmentId } : { code, apartmentId, headId },
        fields: {},
    },
    residents: {
        path: "/residents",
        query: {},
        toRecord: toResident,
        toBody: (draft: ResidenceDraft<"residents">) => ({ ...draft }),
        fields: {},
    },
    stays: {
        path: "/stays",
        query: {},
        toRecord: toStay,
        toBody: ({ type, residentId, guestName, guestIdentity, start, end, address, reason }: ResidenceDraft<"stays">) => ({
            type,
            residentId,
            guestName,
            guestIdentity,
            startDate: start,
            endDate: end,
            address,
            reason,
        }),
        fields: { startDate: "start", endDate: "end" },
    },
    vehicles: {
        path: "/vehicles",
        query: {},
        toRecord: toVehicle,
        toBody: ({ plate, type, apartmentId, owner, start, end }: ResidenceDraft<"vehicles">) => ({
            plate,
            type,
            apartmentId,
            ownerName: owner,
            startDate: start,
            endDate: end || null,
        }),
        fields: { ownerName: "owner", startDate: "start", endDate: "end" },
    },
} as const;

type Resource<K extends ResidenceKind> = {
    path: string;
    query: Record<string, string>;
    toRecord: (dto: never) => ResidenceRecord<K>;
    toBody: (draft: ResidenceDraft<K>, isNew: boolean) => unknown;
    fields: Record<string, string>;
};

const resourceOf = <K extends ResidenceKind>(kind: K) => resources[kind] as unknown as Resource<K>;

/** Ảnh chụp trong lịch sử có dạng response của API: đổi về model như dữ liệu thường. */
const toChange = ({ kind, before, after }: ResidenceChangeDto): ResidenceChange => {
    const map = (value: Record<string, unknown> | null) => (value ? resourceOf(kind).toRecord(value as never) : undefined);
    return { kind, before: map(before), after: map(after) } as ResidenceChange;
};

export class ApiResidenceRepository implements ResidenceRepository {
    async list<K extends ResidenceKind>(kind: K, listQuery: ResidenceListQuery): Promise<ResidencePage<ResidenceRecord<K>>> {
        const { path, query, toRecord } = resourceOf(kind);
        const result = await httpClient.get<Paginated<never>>(path, { ...query, ...listQuery });
        return { items: result.items.map(toRecord), total: result.total, totalPages: result.totalPages };
    }

    async save<K extends ResidenceKind>(kind: K, draft: ResidenceDraft<K>, id?: string): Promise<ResidenceRecord<K>> {
        const { path, toRecord, toBody, fields } = resourceOf(kind);
        const body = toBody(draft, !id);
        const translate = translateApiError({}, fields);
        const dto = await (id ? httpClient.patch<never>(`${path}/${id}`, body) : httpClient.post<never>(path, body)).catch(translate);
        return toRecord(dto);
    }

    async remove(kind: ResidenceKind, id: string): Promise<void> {
        await httpClient.delete(`${resourceOf(kind).path}/${id}`).catch(translateApiError());
    }

    async history(kind: ResidenceKind, id: string): Promise<ResidenceHistoryEntry[]> {
        const changes = await fetchAllPages<ResidenceChangeDto>("/residence-changes", { kind, recordId: id });
        return changes.map((change) => ({ id: change.id, at: change.at, actorName: change.actorName ?? "", change: toChange(change) }));
    }

    async importCsv(kind: ImportKind, csv: string, dryRun: boolean): Promise<ImportResult> {
        const dto = await httpClient
            .post<Omit<ImportResult, "households"> & { households: number | null }>(`/imports/${kind}`, { csv, dryRun })
            .catch(translateApiError());
        const { households, ...rest } = dto;
        return { ...rest, ...(households !== null && { households }) };
    }
}
