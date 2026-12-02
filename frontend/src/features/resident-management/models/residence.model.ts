export const APARTMENT_STATUSES = {
    occupied: "Đang ở",
    rented: "Cho thuê",
    vacant: "Để trống",
} as const;

export interface Apartment {
    id: string;
    code: string;
    floor: string;
    area: string;
    owner: string;
    ownerPhone: string;
    status: keyof typeof APARTMENT_STATUSES;
}

export interface Household {
    id: string;
    code: string;
    apartmentId: string;
    headId: string;
}

export const RESIDENT_STATUSES = {
    active: "Đang cư trú",
    moved: "Đã chuyển đi",
    deceased: "Đã mất",
} as const;

export const GENDERS = { male: "Nam", female: "Nữ" } as const;

export interface Resident {
    id: string;
    name: string;
    birthDate: string;
    gender: keyof typeof GENDERS | "";
    identity: string;
    phone: string;
    email: string;
    householdId: string;
    relationship: string;
    status: keyof typeof RESIDENT_STATUSES;
}

export const STAY_TYPES = { temporary: "Tạm trú", absence: "Tạm vắng" } as const;

export interface Stay {
    id: string;
    /** Nhân khẩu trong hệ thống. Để trống khi người tạm trú đến từ nơi khác (nhập `guestName`). */
    residentId: string;
    guestName: string;
    guestIdentity: string;
    type: keyof typeof STAY_TYPES;
    start: string;
    end: string;
    address: string;
    reason: string;
}

export const VEHICLE_TYPES = { motorbike: "Xe máy", car: "Ô tô" } as const;
export type VehicleType = keyof typeof VEHICLE_TYPES;

/** Phương tiện đăng ký gửi tại chung cư; phí gửi xe tính theo căn hộ đăng ký. */
export interface Vehicle {
    id: string;
    plate: string;
    type: VehicleType;
    apartmentId: string;
    owner: string;
    /** Ngày bắt đầu gửi, `yyyy-mm-dd`. */
    start: string;
    /** Ngày ngừng gửi, `yyyy-mm-dd`; để trống khi vẫn đang gửi. Không xoá để giữ lịch sử tính phí. */
    end: string;
}

export interface ResidenceRecords {
    apartments: Apartment[];
    households: Household[];
    residents: Resident[];
    stays: Stay[];
    vehicles: Vehicle[];
}

export type ResidenceKind = keyof ResidenceRecords;
export type ResidenceRecord<K extends ResidenceKind> = ResidenceRecords[K][number];
export type ResidenceDraft<K extends ResidenceKind> = Omit<ResidenceRecord<K>, "id">;

export type ResidenceChange = {
    [K in ResidenceKind]: { kind: K; before?: ResidenceRecord<K>; after?: ResidenceRecord<K> };
}[ResidenceKind];

export interface ResidenceHistoryEntry {
    id: string;
    at: string;
    change: ResidenceChange;
}

/** Toàn bộ hồ sơ dân cư màn hình đang dùng (tra mã căn, tên chủ hộ, danh sách chọn…). Lịch sử tải riêng theo từng hồ sơ. */
export type ResidenceSnapshot = ResidenceRecords;

export const EMPTY_RESIDENCE: ResidenceSnapshot = { apartments: [], households: [], residents: [], stays: [], vehicles: [] };
