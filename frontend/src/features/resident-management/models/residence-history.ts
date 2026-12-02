import {
    type ResidenceDefinition,
    apartmentDefinition,
    displayField,
    householdDefinition,
    residentDefinition,
    stayDefinition,
    vehicleDefinition,
} from "./residence-fields";
import type { ResidenceHistoryEntry, ResidenceKind, ResidenceRecord, ResidenceSnapshot } from "./residence.model";

const describe = <K extends ResidenceKind>(
    definition: ResidenceDefinition<K>,
    data: ResidenceSnapshot,
    before?: ResidenceRecord<K>,
    after?: ResidenceRecord<K>,
): string => {
    if (!after && before) return `Xóa ${definition.singular} ${definition.name(before)}`;
    if (!before && after) return `Thêm ${definition.singular} ${definition.name(after)}`;
    if (!before || !after) return "";

    const changes = definition.fields.flatMap((field) => {
        if (Reflect.get(before, field.key) === Reflect.get(after, field.key)) return [];
        const previous = displayField(field, before, data) || "—";
        const current = displayField(field, after, data) || "—";
        return [`${field.label}: ${previous} → ${current}`];
    });
    return `${definition.name(after)} · ${changes.join("; ")}`;
};

/**
 * Câu mô tả cho từng mục lịch sử của một hồ sơ (backend đã lọc đúng hồ sơ, kể cả thay đổi của thành viên trong hộ).
 * Bản ghi đã bị xoá không còn trong `data`, nên lấy nhãn (mã căn, tên…) từ ảnh chụp `before` trong lịch sử.
 */
export const describeHistory = (entries: ResidenceHistoryEntry[], data: ResidenceSnapshot) => {
    const labels: ResidenceSnapshot = {
        ...data,
        apartments: [...data.apartments],
        households: [...data.households],
        residents: [...data.residents],
    };
    for (const { change } of entries) {
        if (change.after || !change.before) continue;
        switch (change.kind) {
            case "apartments":
                labels.apartments.push(change.before);
                break;
            case "households":
                labels.households.push(change.before);
                break;
            case "residents":
                labels.residents.push(change.before);
                break;
        }
    }

    return entries.map((entry) => {
        const { change } = entry;
        switch (change.kind) {
            case "apartments":
                return { ...entry, text: describe(apartmentDefinition, labels, change.before, change.after) };
            case "households":
                return { ...entry, text: describe(householdDefinition, labels, change.before, change.after) };
            case "stays":
                return { ...entry, text: describe(stayDefinition, labels, change.before, change.after) };
            case "vehicles":
                return { ...entry, text: describe(vehicleDefinition, labels, change.before, change.after) };
            case "residents":
                return { ...entry, text: describe(residentDefinition, labels, change.before, change.after) };
        }
    });
};
