import { Input } from "@/components/untitledui/base/input/input";
import { Select } from "@/components/untitledui/base/select/select";
import type { ResidenceDefinition, ResidenceField } from "../models/residence-fields";
import type { ResidenceDraft, ResidenceKind, ResidenceSnapshot } from "../models/residence.model";
import { ResidenceDateField } from "./residence-date-field";

interface ResidenceFormProps<K extends ResidenceKind> {
    definition: ResidenceDefinition<K>;
    draft: ResidenceDraft<K>;
    data: ResidenceSnapshot;
    recordId?: string;
    errors: Partial<Record<string, string>>;
    busy: boolean;
    onChange: (field: ResidenceField<K>["key"], value: string) => void;
}

const NO_SELECTION = "none";

export const ResidenceForm = <K extends ResidenceKind>({ definition, draft, data, recordId, errors, busy, onChange }: ResidenceFormProps<K>) => (
    <div className="grid gap-4 sm:grid-cols-2">
        {definition.fields.map((field) => {
            const options = field.options?.(data, recordId);
            const value = String(draft[field.key]);
            const hint = errors[field.key];
            const props = { label: field.label, isRequired: field.required, isDisabled: busy, isInvalid: !!hint };
            if (options) {
                const items = field.required ? options : [{ id: NO_SELECTION, label: "Chưa chỉ định" }, ...options];
                return (
                    <Select
                        key={field.key}
                        {...props}
                        items={items}
                        value={value || (field.required ? null : NO_SELECTION)}
                        onChange={(key) => onChange(field.key, key == null || key === NO_SELECTION ? "" : String(key))}
                        placeholder="Chọn…"
                        hint={hint ?? (field.key === "headId" && !options.length ? "Thêm nhân khẩu vào hộ để chỉ định chủ hộ." : undefined)}
                    >
                        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                    </Select>
                );
            }

            if (field.calendar) {
                return (
                    <ResidenceDateField
                        key={field.key}
                        label={field.label}
                        value={value}
                        error={hint}
                        disabled={busy}
                        onChange={(next) => onChange(field.key, next)}
                    />
                );
            }

            return (
                <Input
                    key={field.key}
                    {...props}
                    placeholder={field.placeholder}
                    inputMode={field.inputMode}
                    value={value}
                    onChange={(next) => onChange(field.key, next)}
                    hint={hint}
                />
            );
        })}
    </div>
);
