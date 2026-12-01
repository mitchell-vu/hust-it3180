export interface Apartment {
    id: string;
    code: string;
    floor: string;
    area: string;
    owner: string;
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

export interface Resident {
    id: string;
    name: string;
    birthDate: string;
    identity: string;
    householdId: string;
    relationship: string;
    status: keyof typeof RESIDENT_STATUSES;
}

export const STAY_TYPES = { temporary: "Tạm trú", absence: "Tạm vắng" } as const;

export interface Stay {
    id: string;
    residentId: string;
    type: keyof typeof STAY_TYPES;
    start: string;
    end: string;
    address: string;
    reason: string;
}

export interface ResidenceRecords {
    apartments: Apartment[];
    households: Household[];
    residents: Resident[];
    stays: Stay[];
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

export interface ResidenceSnapshot extends ResidenceRecords {
    history: ResidenceHistoryEntry[];
}

export const EMPTY_RESIDENCE: ResidenceSnapshot = { apartments: [], households: [], residents: [], stays: [], history: [] };
