import {
    type ResidenceDefinition,
    apartmentDefinition,
    displayField,
    householdDefinition,
    residentDefinition,
    stayDefinition,
    vehicleDefinition,
} from "./residence-fields";
import type { ResidenceHistoryEntry, ResidenceKind, ResidenceRecord } from "./residence.model";

const describe = <K extends ResidenceKind>(definition: ResidenceDefinition<K>, before?: ResidenceRecord<K>, after?: ResidenceRecord<K>): string => {
    if (!after && before) return `Xóa ${definition.singular} ${definition.name(before)}`;
    if (!before && after) return `Thêm ${definition.singular} ${definition.name(after)}`;
    if (!before || !after) return "";

    const changes = definition.fields.flatMap((field) => {
        if (Reflect.get(before, field.key) === Reflect.get(after, field.key)) return [];
        const previous = displayField(field, before) || "—";
        const current = displayField(field, after) || "—";
        return [`${field.label}: ${previous} → ${current}`];
    });
    return `${definition.name(after)} · ${changes.join("; ")}`;
};

/**
 * Câu mô tả cho từng mục lịch sử của một hồ sơ (backend đã lọc đúng hồ sơ, kể cả thay đổi của thành viên trong hộ).
 * Ảnh chụp `before` / `after` có dạng response của API nên đã kèm nhãn (mã căn, tên chủ hộ…) tại thời điểm thay đổi,
 * kể cả khi bản ghi liên kết đã bị xoá.
 */
export const describeHistory = (entries: ResidenceHistoryEntry[]) =>
    entries.map((entry) => {
        const { change } = entry;
        switch (change.kind) {
            case "apartments":
                return { ...entry, text: describe(apartmentDefinition, change.before, change.after) };
            case "households":
                return { ...entry, text: describe(householdDefinition, change.before, change.after) };
            case "stays":
                return { ...entry, text: describe(stayDefinition, change.before, change.after) };
            case "vehicles":
                return { ...entry, text: describe(vehicleDefinition, change.before, change.after) };
            case "residents":
                return { ...entry, text: describe(residentDefinition, change.before, change.after) };
        }
    });
