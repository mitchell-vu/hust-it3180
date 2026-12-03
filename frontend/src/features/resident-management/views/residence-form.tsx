import { DateField } from "@/components/ui/form/date-field";
import { NumberInput } from "@/components/ui/form/number-input";
import { PhoneInput } from "@/components/ui/form/phone-input";
import { Input } from "@/components/untitledui/base/input/input";
import { Select } from "@/components/untitledui/base/select/select";
import { TextArea } from "@/components/untitledui/base/textarea/textarea";
import type { ResidenceDefinition, ResidenceField } from "../models/residence-fields";
import type { ResidenceDraft, ResidenceKind } from "../models/residence.model";
import type { LookupLabels } from "../viewmodels/use-residence-view-model";
import { ResidenceDateRangeField } from "./residence-date-range-field";
import { NO_SELECTION, ResidenceLookupField } from "./residence-lookup-field";

interface ResidenceFormProps<K extends ResidenceKind> {
    definition: ResidenceDefinition<K>;
    draft: ResidenceDraft<K>;
    /** Nhãn hiện tại của các ô tra cứu (mã căn, tên chủ hộ…). */
    labels: LookupLabels;
    recordId?: string;
    errors: Partial<Record<string, string>>;
    busy: boolean;
    lockedField?: ResidenceField<K>["key"];
    onChange: (field: ResidenceField<K>["key"], value: string) => void;
}

export const ResidenceForm = <K extends ResidenceKind>({ definition, draft, labels, recordId, errors, busy, lockedField, onChange }: ResidenceFormProps<K>) => (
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
            const options = field.options?.();
            const value = String(draft[field.key]);
            const hint = errors[field.key];
            const props = {
                label: field.label,
                className: field.fullWidth || field.multiline ? "sm:col-span-2" : undefined,
                isRequired: field.required,
                isDisabled: busy || field.key === lockedField,
                isInvalid: !!hint,
            };
            if (field.lookup) {
                return (
                    <ResidenceLookupField
                        key={field.key}
                        {...props}
                        lookup={field.lookup}
                        value={value}
                        selectedLabel={labels[field.key] ?? ""}
                        recordId={recordId}
                        hint={hint}
                        onChange={(next) => onChange(field.key, next)}
                    />
                );
            }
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
                        hint={hint}
                    >
                        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                    </Select>
                );
            }

            if (field.multiline) {
                return (
                    <TextArea
                        key={field.key}
                        {...props}
                        rows={3}
                        placeholder={field.placeholder}
                        value={value}
                        onChange={(next) => onChange(field.key, next)}
                        hint={hint ?? field.hint}
                    />
                );
            }
            if (field.inputType === "date") {
                return (
                    <DateField
                        key={field.key}
                        label={field.label}
                        className={props.className}
                        required={field.required}
                        disabled={props.isDisabled}
                        error={hint}
                        hint={field.hint}
                        value={value}
                        onChange={(next) => onChange(field.key, next)}
                    />
                );
            }

            if (field.inputType === "tel")
                return (
                    <PhoneInput
                        key={field.key}
                        {...props}
                        placeholder={field.placeholder}
                        value={value}
                        onChange={(next) => onChange(field.key, next)}
                        hint={hint ?? field.hint}
                    />
                );

            if (field.inputMode)
                return (
                    <NumberInput
                        key={field.key}
                        {...props}
                        decimal={field.inputMode === "decimal"}
                        placeholder={field.placeholder}
                        value={value}
                        onChange={(next) => onChange(field.key, next)}
                        hint={hint ?? field.hint}
                    />
                );

            return (
                <Input
                    key={field.key}
                    {...props}
                    placeholder={field.placeholder}
                    type={field.inputType}
                    value={value}
                    onChange={(next) => onChange(field.key, next)}
                    hint={hint ?? field.hint}
                />
            );
        })}
    </div>
);
