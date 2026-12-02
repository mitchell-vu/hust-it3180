import { Input } from "@/components/untitledui/base/input/input";
import { Select } from "@/components/untitledui/base/select/select";
import type { ResidenceDefinition, ResidenceField } from "../models/residence-fields";
import type { ResidenceDraft, ResidenceKind, ResidenceSnapshot } from "../models/residence.model";
import { ResidenceDateRangeField } from "./residence-date-range-field";

interface ResidenceFormProps<K extends ResidenceKind> {
    definition: ResidenceDefinition<K>;
    draft: ResidenceDraft<K>;
    data: ResidenceSnapshot;
    recordId?: string;
    errors: Partial<Record<string, string>>;
    busy: boolean;
    lockedField?: ResidenceField<K>["key"];
    onChange: (field: ResidenceField<K>["key"], value: string) => void;
}

const NO_SELECTION = "none";

export const ResidenceForm = <K extends ResidenceKind>({ definition, draft, data, recordId, errors, busy, lockedField, onChange }: ResidenceFormProps<K>) => (
    <div className="grid gap-4 sm:grid-cols-2">
        {definition.fields.map((field) => {
            const range = definition.dateRange;
            if (range && field.key === range.end) return null;
            if (field.visible && !field.visible(draft)) return null;
            if (range && field.key === range.start) {
                return (
                    <ResidenceDateRangeField
                        key={field.key}
                        start={String(draft[range.start])}
                        end={String(draft[range.end])}
                        error={errors[range.start] ?? errors[range.end]}
                        disabled={busy}
                        onChange={(start, end) => {
                            onChange(range.start, start);
                            onChange(range.end, end);
                        }}
                    />
                );
            }
            const options = field.options?.(data, recordId);
            const value = String(draft[field.key]);
            const hint = errors[field.key];
            const props = {
                label: field.label,
                className: field.fullWidth ? "sm:col-span-2" : undefined,
                isRequired: field.required,
                isDisabled: busy || field.key === lockedField,
                isInvalid: !!hint,
            };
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

            return (
                <Input
                    key={field.key}
                    {...props}
                    placeholder={field.placeholder}
                    inputMode={field.inputMode}
                    type={field.inputType}
                    value={value}
                    onChange={(next) => onChange(field.key, next)}
                    hint={hint}
                />
            );
        })}
    </div>
);
