import {
    APARTMENT_STATUSES,
    GENDERS,
    RESIDENT_STATUSES,
    type ResidenceDraft,
    type ResidenceKind,
    type ResidenceRecord,
    type ResidenceSnapshot,
    STAY_TYPES,
    type Stay,
    VEHICLE_TYPES,
} from "./residence.model";

interface FieldOption {
    id: string;
    label: string;
}

export interface ResidenceField<K extends ResidenceKind> {
    key: keyof ResidenceDraft<K> & string;
    label: string;
    required?: boolean;
    fullWidth?: boolean;
    placeholder?: string;
    toInput?: (value: string) => string;
    fromInput?: (value: string) => string;
    inputMode?: "numeric" | "decimal";
    options?: (data: ResidenceSnapshot, recordId?: string) => FieldOption[];
    display?: (record: ResidenceRecord<K>, data: ResidenceSnapshot) => string;
    /** Ẩn trường khi không áp dụng cho bản nháp hiện tại. */
    visible?: (draft: ResidenceDraft<K>) => boolean;
    inputType?: "email" | "tel";
}

export interface ResidenceDefinition<K extends ResidenceKind> {
    title: string;
    singular: string;
    fields: ResidenceField<K>[];
    columns: ResidenceField<K>["key"][];
    /** Cột tính toán, không phải trường nhập (ví dụ số thành viên của hộ). Hiện sau các cột trường. */
    extraColumns?: { id: string; label: string; display: (record: ResidenceRecord<K>, data: ResidenceSnapshot) => string }[];
    dateRange?: { start: ResidenceField<K>["key"]; end: ResidenceField<K>["key"] };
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
    empty: { code: "", floor: "", area: "", owner: "", ownerPhone: "", status: "vacant" },
    name: (record) => record.code,
    columns: ["code", "floor", "area", "owner", "status"],
    fields: [
        { key: "code", label: "Mã căn hộ", required: true },
        { key: "floor", label: "Tầng", required: true, inputMode: "numeric" },
        { key: "area", label: "Diện tích (m²)", required: true, inputMode: "decimal" },
        {
            key: "status",
            label: "Tình trạng",
            required: true,
            options: () => Object.entries(APARTMENT_STATUSES).map(([id, label]) => ({ id, label })),
            display: (record) => APARTMENT_STATUSES[record.status] ?? "",
        },
        { key: "owner", label: "Chủ sở hữu" },
        { key: "ownerPhone", label: "SĐT chủ sở hữu", inputType: "tel" },
    ],
};

export const householdDefinition: ResidenceDefinition<"households"> = {
    title: "Hộ khẩu",
    singular: "hộ khẩu",
    empty: { code: "", apartmentId: "", headId: "" },
    name: (record) => record.code,
    columns: ["code", "apartmentId", "headId"],
    extraColumns: [
        {
            id: "memberCount",
            label: "Số thành viên",
            // Chỉ đếm người đang cư trú; người đã chuyển đi / đã mất vẫn nằm trong lịch sử của hộ.
            display: (record, data) => String(data.residents.filter((item) => item.householdId === record.id && item.status === "active").length),
        },
    ],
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
            fullWidth: true,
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
    empty: { name: "", birthDate: "", gender: "", identity: "", phone: "", email: "", householdId: "", relationship: "", status: "active" },
    name: (record) => record.name,
    columns: ["name", "householdId", "birthDate", "gender", "phone", "status"],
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
        {
            key: "gender",
            label: "Giới tính",
            required: true,
            options: () => Object.entries(GENDERS).map(([id, label]) => ({ id, label })),
            display: (record) => (record.gender ? GENDERS[record.gender] : ""),
        },
        { key: "identity", label: "Số CCCD/CMND" },
        { key: "phone", label: "Số điện thoại", inputType: "tel" },
        { key: "email", label: "Email", inputType: "email" },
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

/** Tạm trú của người ngoài hệ thống: chưa chọn nhân khẩu. */
export const isGuestStay = (draft: Pick<Stay, "type" | "residentId">) => draft.type === "temporary" && !draft.residentId;

export const stayPersonName = (record: Pick<Stay, "residentId" | "guestName">, data: ResidenceSnapshot) =>
    record.residentId ? (data.residents.find(({ id }) => id === record.residentId)?.name ?? "") : record.guestName ? record.guestName + " (ngoài hộ)" : "";

export const stayDefinition: ResidenceDefinition<"stays"> = {
    title: "Tạm trú / Tạm vắng",
    singular: "đăng ký cư trú",
    empty: { residentId: "", guestName: "", guestIdentity: "", type: "temporary", start: "", end: "", address: "", reason: "" },
    name: (record) => STAY_TYPES[record.type] + " · " + toDateInput(record.start),
    columns: ["residentId", "type", "start", "end", "address"],
    dateRange: { start: "start", end: "end" },
    fields: [
        {
            key: "type",
            label: "Loại đăng ký",
            required: true,
            options: () => Object.entries(STAY_TYPES).map(([id, label]) => ({ id, label })),
            display: (record) => STAY_TYPES[record.type],
        },
        {
            key: "residentId",
            label: "Nhân khẩu",
            // Tạm trú có thể là người từ nơi khác đến, chưa có trong hộ khẩu nào.
            required: false,
            options: (data) => data.residents.map(({ id, name, birthDate }) => ({ id, label: name + " · " + toDateInput(birthDate) })),
            display: (record, data) => stayPersonName(record, data),
        },
        {
            key: "guestName",
            label: "Họ tên người tạm trú",
            required: true,
            visible: (draft) => isGuestStay(draft),
            display: (record) => record.guestName ?? "",
        },
        {
            key: "guestIdentity",
            label: "CCCD người tạm trú",
            visible: (draft) => isGuestStay(draft),
            display: (record) => record.guestIdentity ?? "",
        },
        {
            key: "start",
            label: "Từ ngày",
            required: true,
            display: (record) => toDateInput(record.start),
        },
        {
            key: "end",
            label: "Đến ngày",
            required: true,
            display: (record) => toDateInput(record.end),
        },
        { key: "address", label: "Địa chỉ tạm trú / nơi đến", required: true },
        { key: "reason", label: "Lý do" },
    ],
};

const optionalDate = (value: string) => (value ? toDateInput(value) : "");

export const isVehicleActive = (vehicle: { end: string }, today = new Date().toISOString().slice(0, 10)) => !vehicle.end || vehicle.end >= today;

export const vehicleDefinition: ResidenceDefinition<"vehicles"> = {
    title: "Phương tiện",
    singular: "phương tiện",
    empty: { plate: "", type: "motorbike", apartmentId: "", owner: "", start: "", end: "" },
    name: (record) => record.plate,
    columns: ["plate", "type", "apartmentId", "owner", "start", "end"],
    extraColumns: [{ id: "status", label: "Trạng thái", display: (record) => (isVehicleActive(record) ? "Đang gửi" : "Đã ngừng gửi") }],
    fields: [
        { key: "plate", label: "Biển số", required: true, placeholder: "29A-123.45", fromInput: (value) => value.toUpperCase() },
        {
            key: "type",
            label: "Loại phương tiện",
            required: true,
            options: () => Object.entries(VEHICLE_TYPES).map(([id, label]) => ({ id, label })),
            display: (record) => VEHICLE_TYPES[record.type],
        },
        {
            key: "apartmentId",
            label: "Căn hộ",
            required: true,
            options: (data) => data.apartments.map(({ id, code, owner }) => ({ id, label: code + (owner ? " · " + owner : "") })),
            display: (record, data) => data.apartments.find((item) => item.id === record.apartmentId)?.code ?? "",
        },
        { key: "owner", label: "Chủ xe" },
        {
            key: "start",
            label: "Ngày bắt đầu gửi",
            placeholder: "dd/mm/yyyy",
            required: true,
            toInput: toDateInput,
            fromInput: fromDateInput,
            display: (record) => toDateInput(record.start),
        },
        {
            key: "end",
            label: "Ngày ngừng gửi",
            placeholder: "Để trống nếu vẫn đang gửi",
            toInput: optionalDate,
            fromInput: fromDateInput,
            display: (record) => optionalDate(record.end),
        },
    ],
};
