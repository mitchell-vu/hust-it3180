import { ComboBox } from "@/components/untitledui/base/select/combobox";
import { Select } from "@/components/untitledui/base/select/select";
import type { ResidenceLookup } from "../models/residence-fields";
import { residenceRepository } from "../resident-management.container";
import { useResidenceLookup } from "../viewmodels/use-residence-lookups";

/** Mục "không chọn" cho trường không bắt buộc (ví dụ chủ hộ, nhân khẩu của đăng ký tạm trú). */
export const NO_SELECTION = "none";

interface ResidenceLookupFieldProps {
    lookup: ResidenceLookup;
    label: string;
    value: string;
    selectedLabel: string;
    recordId?: string;
    className?: string;
    isRequired?: boolean;
    isDisabled?: boolean;
    isInvalid?: boolean;
    hint?: string;
    onChange: (value: string) => void;
}

/** Ô chọn hồ sơ liên kết, tìm phía server khi gõ (ghép ComboBox của UntitledUI với `useResidenceLookup`). */
export const ResidenceLookupField = ({ lookup, label, value, selectedLabel, recordId, hint, onChange, ...props }: ResidenceLookupFieldProps) => {
    const vm = useResidenceLookup(lookup, residenceRepository, { recordId, value, selectedLabel });
    const items = props.isRequired ? vm.options : [{ id: NO_SELECTION, label: "Chưa chỉ định" }, ...vm.options];

    return (
        <ComboBox
            {...props}
            label={label}
            shortcut={false}
            placeholder={vm.loading ? "Đang tải…" : "Gõ để tìm…"}
            items={items}
            selectedKey={value || (props.isRequired ? null : NO_SELECTION)}
            inputValue={vm.input}
            onInputChange={vm.setInput}
            onSelectionChange={(key) => {
                const id = key == null || key === NO_SELECTION ? "" : String(key);
                vm.select(id ? vm.options.find((option) => option.id === id) : undefined);
                onChange(id);
            }}
            hint={hint ?? vm.error ?? vm.hint}
        >
            {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
        </ComboBox>
    );
};
