import { RESIDENT_STATUSES, type ResidenceDraft, type ResidenceKind, type ResidenceRecord, type ResidenceSnapshot, STAY_TYPES } from "./residence.model";

interface FieldOption {
    id: string;
    label: string;
}

export interface ResidenceField<K extends ResidenceKind> {
    key: keyof ResidenceDraft<K> & string;
    label: string;
    required?: boolean;
    placeholder?: string;
    toInput?: (value: string) => string;
    fromInput?: (value: string) => string;
    inputMode?: "numeric" | "decimal";
    options?: (data: ResidenceSnapshot, recordId?: string) => FieldOption[];
    display?: (record: ResidenceRecord<K>, data: ResidenceSnapshot) => string;
}

export interface ResidenceDefinition<K extends ResidenceKind> {
    title: string;
    singular: string;
    fields: ResidenceField<K>[];
    columns: ResidenceField<K>["key"][];
    empty: ResidenceDraft<K>;
    name: (record: ResidenceRecord<K>) => string;
}

const dateFormat = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });

const toDateInput = (value: string) => (/^\d{4}-\d{2}-\d{2}$/.test(value) ? value.split("-").reverse().join("/") : value);
const fromDateInput = (value: string) => {
    const parts = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
    if (!parts) return value;
    const [, day, month, year] = parts;
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
};

export const apartmentDefinition: ResidenceDefinition<"apartments"> = {
    title: "Căn hộ",
    singular: "căn hộ",
    empty: { code: "", floor: "", area: "", owner: "" },
    name: (record) => record.code,
    columns: ["code", "floor", "area", "owner"],
    fields: [
        { key: "code", label: "Mã căn hộ", required: true },
        { key: "floor", label: "Tầng", required: true, inputMode: "numeric" },
        { key: "area", label: "Diện tích (m²)", required: true, inputMode: "decimal" },
        { key: "owner", label: "Chủ sở hữu" },
    ],
};

export const householdDefinition: ResidenceDefinition<"households"> = {
    title: "Hộ khẩu",
    singular: "hộ khẩu",
    empty: { code: "", apartmentId: "", headId: "" },
    name: (record) => record.code,
    columns: ["code", "apartmentId", "headId"],
    fields: [
        { key: "code", label: "Mã hộ khẩu", required: true },
        {
            key: "apartmentId",
            label: "Căn hộ",
            required: true,
            options: (data) => data.apartments.map(({ id, code }) => ({ id, label: code })),
            display: (record, data) => data.apartments.find((item) => item.id === record.apartmentId)?.code ?? "",
        },
        {
            key: "headId",
            label: "Chủ hộ",
            options: (data, id) =>
                data.residents
                    .filter((item) => item.householdId === id && item.status === "active")
                    .map(({ id, name, birthDate }) => ({ id, label: `${name} · ${dateFormat.format(new Date(birthDate))}` })),
            display: (record, data) => data.residents.find((item) => item.id === record.headId)?.name ?? "",
        },
    ],
};

export const residentDefinition: ResidenceDefinition<"residents"> = {
    title: "Nhân khẩu",
    singular: "nhân khẩu",
    empty: { name: "", birthDate: "", identity: "", householdId: "", relationship: "", status: "active" },
    name: (record) => record.name,
    columns: ["name", "householdId", "birthDate", "status"],
    fields: [
        { key: "name", label: "Họ và tên", required: true },
        {
            key: "birthDate",
            label: "Ngày sinh",
            placeholder: "dd/mm/yyyy",
            toInput: toDateInput,
            fromInput: fromDateInput,
            required: true,
            display: (record) => dateFormat.format(new Date(record.birthDate)),
        },
        { key: "identity", label: "Số CCCD/CMND" },
        {
            key: "householdId",
            label: "Hộ khẩu",
            required: true,
            options: (data) => data.households.map(({ id, code }) => ({ id, label: code })),
            display: (record, data) => data.households.find((item) => item.id === record.householdId)?.code ?? "",
        },
        { key: "relationship", label: "Quan hệ với chủ hộ" },
        {
            key: "status",
            label: "Trạng thái cư trú",
            required: true,
            options: () => Object.entries(RESIDENT_STATUSES).map(([id, label]) => ({ id, label })),
            display: (record) => RESIDENT_STATUSES[record.status],
        },
    ],
};

export const displayField = <K extends ResidenceKind>(field: ResidenceField<K>, record: ResidenceRecord<K>, data: ResidenceSnapshot) =>
    field.display?.(record, data) ?? String((record as ResidenceDraft<K>)[field.key]);

export const normalizeSearch = (value: string) => value.trim().toLocaleLowerCase("vi").normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");

export const stayDefinition: ResidenceDefinition<"stays"> = {
    title: "Tạm trú / Tạm vắng",
    singular: "đăng ký cư trú",
    empty: { residentId: "", type: "temporary", start: "", end: "", address: "", reason: "" },
    name: (record) => STAY_TYPES[record.type] + " · " + toDateInput(record.start),
    columns: ["residentId", "type", "start", "end", "address"],
    fields: [
        {
            key: "residentId",
            label: "Nhân khẩu",
            required: true,
            options: (data) => data.residents.map(({ id, name, birthDate }) => ({ id, label: name + " · " + toDateInput(birthDate) })),
            display: (record, data) => data.residents.find(({ id }) => id === record.residentId)?.name ?? "",
        },
        {
            key: "type",
            label: "Loại đăng ký",
            required: true,
            options: () => Object.entries(STAY_TYPES).map(([id, label]) => ({ id, label })),
            display: (record) => STAY_TYPES[record.type],
        },
        {
            key: "start",
            label: "Từ ngày",
            required: true,
            placeholder: "dd/mm/yyyy",
            toInput: toDateInput,
            fromInput: fromDateInput,
            display: (record) => toDateInput(record.start),
        },
        {
            key: "end",
            label: "Đến ngày",
            required: true,
            placeholder: "dd/mm/yyyy",
            toInput: toDateInput,
            fromInput: fromDateInput,
            display: (record) => toDateInput(record.end),
        },
        { key: "address", label: "Địa chỉ tạm trú / nơi đến", required: true },
        { key: "reason", label: "Lý do" },
    ],
};
