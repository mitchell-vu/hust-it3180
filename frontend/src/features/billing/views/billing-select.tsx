import { Select } from "@/components/untitledui/base/select/select";

interface BillingSelectProps {
    label: string;
    items: { id: string; label: string }[];
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
    error?: string;
}
export const BillingSelect = ({ label, items, value, onChange, disabled, error }: BillingSelectProps) => (
    <Select
        label={label}
        placeholder="Chọn…"
        items={items}
        value={value || null}
        isDisabled={disabled}
        isInvalid={!!error}
        hint={error}
        onChange={(key) => {
            if (key != null) onChange(String(key));
        }}
    >
        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
    </Select>
);
