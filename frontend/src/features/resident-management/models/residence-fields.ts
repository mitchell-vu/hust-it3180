import { formatNumber, formatPhone } from "@/utils/format";
import {
    APARTMENT_STATUSES,
    GENDERS,
    RESIDENT_STATUSES,
    type ResidenceDraft,
    type ResidenceFilter,
    type ResidenceKind,
    type ResidenceRecord,
    STAY_TYPES,
    type Stay,
    VEHICLE_TYPES,
} from "./residence.model";

export interface FieldOption {
    id: string;
    label: string;
}

/** Hồ sơ dùng làm danh sách chọn cho một trường (căn hộ của hộ khẩu, hộ khẩu của nhân khẩu…). */
export type LookupSource = "apartments" | "households" | "residents";

/** Dropdown tra cứu phía server: chỉ tải khi mở form, tìm theo chữ gõ vào. */
export type ResidenceLookup = {
    [S in LookupSource]: {
        source: S;
        label: (record: ResidenceRecord<S>) => string;
        /** Lọc thêm theo hồ sơ đang sửa; trả `null` khi chưa thể có lựa chọn (ví dụ chủ hộ của hộ chưa lưu). */
        filter?: (recordId?: string) => ResidenceFilter | null;
        /** Gợi ý khi không có lựa chọn nào. */
        emptyHint: string;
    };
}[LookupSource];

export interface ResidenceField<K extends ResidenceKind> {
    key: keyof ResidenceDraft<K> & string;
    label: string;
    required?: boolean;
    fullWidth?: boolean;
    placeholder?: string;
    toInput?: (value: string) => string;
    fromInput?: (value: string) => string;
    inputMode?: "numeric" | "decimal";
    /** Lựa chọn cố định (tình trạng, giới tính…). */
    options?: () => FieldOption[];
    /** Lựa chọn là hồ sơ khác, tra cứu qua API. `display` của trường cho nhãn của lựa chọn đang chọn. */
    lookup?: ResidenceLookup;
    display?: (record: ResidenceRecord<K>) => string;
    /** Ẩn trường khi không áp dụng cho bản nháp hiện tại. */
    visible?: (draft: ResidenceDraft<K>) => boolean;
    /** `date`: chọn bằng Date Picker, giá trị nháp dạng `yyyy-mm-dd`. */
    inputType?: "email" | "tel" | "date";
    /** Gợi ý dưới ô nhập. */
    hint?: string;
    /** Nội dung dài (địa chỉ, lý do…): ô nhiều dòng, chiếm cả hàng. */
    multiline?: boolean;
}

export interface ResidenceDefinition<K extends ResidenceKind> {
    title: string;
    singular: string;
    fields: ResidenceField<K>[];
    columns: ResidenceField<K>["key"][];
    /** Cột tính toán, không phải trường nhập (ví dụ số thành viên của hộ). Hiện sau các cột trường. */
    extraColumns?: { id: string; label: string; display: (record: ResidenceRecord<K>) => string }[];
    dateRange?: { start: ResidenceField<K>["key"]; end: ResidenceField<K>["key"] };
    empty: ResidenceDraft<K>;
    name: (record: ResidenceRecord<K>) => string;
}

const dateFormat = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });

const birthLabel = ({ name, birthDate }: { name: string; birthDate: string }) => `${name} - ${dateFormat.format(new Date(birthDate))}`;

const toDateInput = (value: string) => (/^\d{4}-\d{2}-\d{2}$/.test(value) ? value.split("-").reverse().join("/") : value);
export const apartmentDefinition: ResidenceDefinition<"apartments"> = {
    title: "Căn hộ",
    singular: "căn hộ",
    empty: { code: "", floor: "", area: "", owner: "", ownerPhone: "", status: "vacant" },
    name: (record) => record.code,
    columns: ["code", "floor", "area", "owner", "status"],
    fields: [
        { key: "code", label: "Mã căn hộ", required: true },
        { key: "floor", label: "Tầng", required: true, inputMode: "numeric", display: (record) => formatNumber(record.floor) },
        { key: "area", label: "Diện tích (m²)", required: true, inputMode: "decimal", display: (record) => formatNumber(record.area) },
        {
            key: "status",
            label: "Tình trạng",
            required: true,
            options: () => Object.entries(APARTMENT_STATUSES).map(([id, label]) => ({ id, label })),
            display: (record) => APARTMENT_STATUSES[record.status] ?? "",
        },
        { key: "owner", label: "Chủ sở hữu" },
        { key: "ownerPhone", label: "SĐT chủ sở hữu", inputType: "tel", display: (record) => formatPhone(record.ownerPhone) },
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
            // Backend chỉ đếm người đang cư trú; người đã chuyển đi / đã mất vẫn nằm trong lịch sử của hộ.
            display: (record) => formatNumber(record.memberCount),
        },
    ],
    fields: [
        { key: "code", label: "Mã hộ khẩu", required: true },
        {
            key: "apartmentId",
            label: "Căn hộ",
            required: true,
            lookup: { source: "apartments", label: (apartment) => apartment.code, emptyHint: "Chưa có căn hộ. Thêm căn hộ trước khi tạo hộ khẩu." },
            display: (record) => record.apartmentCode,
        },
        {
            key: "headId",
            label: "Chủ hộ",
            fullWidth: true,
            lookup: {
                source: "residents",
                label: birthLabel,
                filter: (householdId) => (householdId ? { householdId, status: "active" } : null),
                emptyHint: "Thêm nhân khẩu vào hộ để chỉ định chủ hộ.",
            },
            display: (record) => record.headName,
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
            inputType: "date",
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
        { key: "phone", label: "Số điện thoại", inputType: "tel", display: (record) => formatPhone(record.phone) },
        { key: "email", label: "Email", inputType: "email" },
        {
            key: "householdId",
            label: "Hộ khẩu",
            required: true,
            lookup: { source: "households", label: (household) => household.code, emptyHint: "Chưa có hộ khẩu. Thêm hộ khẩu trước khi tạo nhân khẩu." },
            display: (record) => record.householdCode,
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

export const displayField = <K extends ResidenceKind>(field: ResidenceField<K>, record: ResidenceRecord<K>) =>
    field.display?.(record) ?? String((record as ResidenceDraft<K>)[field.key] ?? "");

/** Tạm trú của người ngoài hệ thống: chưa chọn nhân khẩu. */
export const isGuestStay = (draft: Pick<Stay, "type" | "residentId">) => draft.type === "temporary" && !draft.residentId;

export const stayPersonName = (record: Pick<Stay, "residentId" | "residentName" | "guestName">) =>
    record.residentId ? record.residentName : record.guestName ? record.guestName + " (ngoài hộ)" : "";

export const stayDefinition: ResidenceDefinition<"stays"> = {
    title: "Tạm trú / Tạm vắng",
    singular: "đăng ký cư trú",
    empty: { residentId: "", guestName: "", guestIdentity: "", type: "temporary", start: "", end: "", address: "", reason: "" },
    name: (record) => STAY_TYPES[record.type] + " - " + toDateInput(record.start),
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
            lookup: { source: "residents", label: birthLabel, emptyHint: "Chưa có nhân khẩu. Nhập họ tên người tạm trú bên dưới." },
            display: (record) => stayPersonName(record),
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
        { key: "address", label: "Địa chỉ tạm trú / nơi đến", required: true, multiline: true },
        { key: "reason", label: "Lý do", multiline: true },
    ],
};

const optionalDate = (value: string) => (value ? toDateInput(value) : "");

export const vehicleDefinition: ResidenceDefinition<"vehicles"> = {
    title: "Phương tiện",
    singular: "phương tiện",
    empty: { plate: "", type: "motorbike", apartmentId: "", owner: "", start: "", end: "" },
    name: (record) => record.plate,
    columns: ["plate", "type", "apartmentId", "owner", "start", "end"],
    extraColumns: [{ id: "status", label: "Trạng thái", display: (record) => (record.active ? "Đang gửi" : "Đã ngừng gửi") }],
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
            lookup: { source: "apartments", label: ({ code, owner }) => code + (owner ? " - " + owner : ""), emptyHint: "Chưa có căn hộ. Thêm căn hộ trước." },
            display: (record) => record.apartmentCode,
        },
        { key: "owner", label: "Chủ xe" },
        {
            key: "start",
            label: "Ngày bắt đầu gửi",
            inputType: "date",
            required: true,
            display: (record) => toDateInput(record.start),
        },
        {
            key: "end",
            label: "Ngày ngừng gửi",
            inputType: "date",
            hint: "Để trống nếu vẫn đang gửi.",
            display: (record) => optionalDate(record.end),
        },
    ],
};
