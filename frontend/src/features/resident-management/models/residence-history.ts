import { type ResidenceDefinition, apartmentDefinition, displayField, householdDefinition, residentDefinition, stayDefinition } from "./residence-fields";
import type { ResidenceKind, ResidenceRecord, ResidenceSnapshot } from "./residence.model";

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

export const getRecordHistory = (kind: ResidenceKind, id: string, data: ResidenceSnapshot) => {
    const labels: ResidenceSnapshot = {
        ...data,
        apartments: [...data.apartments],
        households: [...data.households],
        residents: [...data.residents],
    };
    for (const { change } of data.history) {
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

    return data.history.flatMap((entry) => {
        const { change } = entry;
        const own = change.kind === kind && (change.after ?? change.before)?.id === id;
        const householdMember = kind === "households" && change.kind === "residents" && (change.before?.householdId === id || change.after?.householdId === id);
        if (!own && !householdMember) return [];

        switch (change.kind) {
            case "apartments":
                return [{ ...entry, text: describe(apartmentDefinition, labels, change.before, change.after) }];
            case "households":
                return [{ ...entry, text: describe(householdDefinition, labels, change.before, change.after) }];
            case "stays":
                return [{ ...entry, text: describe(stayDefinition, labels, change.before, change.after) }];
            case "residents":
                return [{ ...entry, text: describe(residentDefinition, labels, change.before, change.after) }];
        }
    });
};
