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

export type HistoryAction = "create" | "update" | "delete";

export interface HistoryFieldChange {
    label: string;
    /** Rỗng = trước / sau đó chưa có giá trị. */
    from: string;
    to: string;
}

export interface HistoryDescription {
    action: HistoryAction;
    /** Loại hồ sơ bị thay đổi: lịch sử hộ khẩu có cả thay đổi của nhân khẩu trong hộ. */
    kind: ResidenceKind;
    /** Loại hồ sơ, ví dụ "hộ khẩu". */
    subject: string;
    /** Tên hồ sơ, ví dụ "HK-901". */
    name: string;
    changes: HistoryFieldChange[];
}

const describe = <K extends ResidenceKind>(
    kind: K,
    definition: ResidenceDefinition<K>,
    before?: ResidenceRecord<K>,
    after?: ResidenceRecord<K>,
): HistoryDescription | undefined => {
    const subject = definition.singular;
    if (!after && before) return { action: "delete", kind, subject, name: definition.name(before), changes: [] };
    if (!before && after) return { action: "create", kind, subject, name: definition.name(after), changes: [] };
    if (!before || !after) return undefined;

    const changes = definition.fields.flatMap((field) =>
        Reflect.get(before, field.key) === Reflect.get(after, field.key)
            ? []
            : [{ label: field.label, from: displayField(field, before), to: displayField(field, after) }],
    );
    return { action: "update", kind, subject, name: definition.name(after), changes };
};

/**
 * Mô tả có cấu trúc cho từng mục lịch sử của một hồ sơ (backend đã lọc đúng hồ sơ, kể cả thay đổi của thành viên trong hộ).
 * Ảnh chụp `before` / `after` có dạng response của API nên đã kèm nhãn (mã căn, tên chủ hộ…) tại thời điểm thay đổi,
 * kể cả khi bản ghi liên kết đã bị xoá.
 */
export const describeHistory = (entries: ResidenceHistoryEntry[]) =>
    entries.map((entry) => {
        const { change } = entry;
        switch (change.kind) {
            case "apartments":
                return { ...entry, description: describe(change.kind, apartmentDefinition, change.before, change.after) };
            case "households":
                return { ...entry, description: describe(change.kind, householdDefinition, change.before, change.after) };
            case "stays":
                return { ...entry, description: describe(change.kind, stayDefinition, change.before, change.after) };
            case "vehicles":
                return { ...entry, description: describe(change.kind, vehicleDefinition, change.before, change.after) };
            case "residents":
                return { ...entry, description: describe(change.kind, residentDefinition, change.before, change.after) };
        }
    });
