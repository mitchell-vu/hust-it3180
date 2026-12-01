import { RadioButton, RadioGroup } from "@/components/untitledui/base/radio-buttons/radio-buttons";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, USER_ROLES, type UserRole } from "@/features/auth";

interface RoleRadioGroupProps {
    value: UserRole;
    onChange: (role: UserRole) => void;
    label?: string;
    isDisabled?: boolean;
}

/** Chọn vai trò, mỗi lựa chọn có mô tả quyền đi kèm. */
export const RoleRadioGroup = ({ value, onChange, label = "Vai trò", isDisabled }: RoleRadioGroupProps) => (
    <RadioGroup aria-label={label} value={value} onChange={(v) => onChange(v as UserRole)} isDisabled={isDisabled} className="gap-3">
        <p className="text-sm font-medium text-secondary">{label}</p>
        {USER_ROLES.map((role) => (
            <RadioButton key={role} value={role} label={ROLE_LABELS[role]} hint={ROLE_DESCRIPTIONS[role]} />
        ))}
    </RadioGroup>
);
