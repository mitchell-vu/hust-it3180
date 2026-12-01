import { useId, useState } from "react";
import { type CalendarDate, parseDate } from "@internationalized/date";
import { type DateValue, I18nProvider } from "react-aria-components";
import { DatePicker } from "@/components/untitledui/application/date-picker/date-picker";
import { HintText } from "@/components/untitledui/base/input/hint-text";

interface ResidenceDateFieldProps {
    label: string;
    value: string;
    error?: string;
    disabled: boolean;
    onChange: (value: string) => void;
}

const asDate = (value: string): CalendarDate | null => {
    try {
        return value ? parseDate(value) : null;
    } catch {
        return null;
    }
};

export const ResidenceDateField = ({ label, value, error, disabled, onChange }: ResidenceDateFieldProps) => {
    const id = useId();
    const [isOpen, setIsOpen] = useState(false);
    const [draft, setDraft] = useState<DateValue | null>(null);
    const selected = asDate(value);

    return (
        <div className="flex flex-col gap-1.5">
            <span id={id} className="text-sm font-medium text-secondary">
                {label}{" "}
                <span aria-hidden="true" className="text-brand-tertiary">
                    *
                </span>
            </span>
            <I18nProvider locale="vi-VN">
                <DatePicker
                    aria-labelledby={id}
                    aria-describedby={error ? id + "-error" : undefined}
                    isRequired
                    isDisabled={disabled}
                    isInvalid={!!error}
                    isOpen={isOpen}
                    onOpenChange={(open) => {
                        if (open) setDraft(selected);
                        setIsOpen(open);
                    }}
                    value={isOpen ? draft : selected}
                    onChange={setDraft}
                    onApply={() => onChange(draft?.toString() ?? "")}
                    size="md"
                    className="[&_[role=group]>button]:w-full [&_[role=group]>button]:justify-start"
                />
            </I18nProvider>
            {error && (
                <HintText id={id + "-error"} isInvalid>
                    {error}
                </HintText>
            )}
        </div>
    );
};
