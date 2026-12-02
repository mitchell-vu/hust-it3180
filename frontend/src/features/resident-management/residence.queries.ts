import type { ResidenceKind } from "./models/residence.model";

/** Khoá cache TanStack Query của cụm dân cư. Ghi bất kỳ hồ sơ nào → invalidate `residenceKeys.all`. */
export const residenceKeys = {
    all: ["residence"] as const,
    records: () => [...residenceKeys.all, "records"] as const,
    history: (kind: ResidenceKind, id: string) => [...residenceKeys.all, "history", kind, id] as const,
};
