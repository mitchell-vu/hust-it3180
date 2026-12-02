import { useId, useState } from "react";
import { type CalendarDate, parseDate } from "@internationalized/date";
import { type DateValue, I18nProvider } from "react-aria-components";
import { DateRangePicker } from "@/components/untitledui/application/date-picker/date-range-picker";

interface ResidenceDateRangeFieldProps {
    start: string;
    end: string;
    error?: string;
    disabled: boolean;
    onChange: (start: string, end: string) => void;
}

const asDate = (value: string): CalendarDate | null => {
    try {
        return value ? parseDate(value) : null;
    } catch {
        return null;
    }
};

export const ResidenceDateRangeField = ({ start, end, error, disabled, onChange }: ResidenceDateRangeFieldProps) => {
    const id = useId();
    const [isOpen, setIsOpen] = useState(false);
    const [draft, setDraft] = useState<{ start: DateValue; end: DateValue } | null>(null);
    const startDate = asDate(start);
    const endDate = asDate(end);
    const selected = startDate && endDate ? { start: startDate, end: endDate } : null;

    return (
        <div className="flex flex-col gap-1.5 sm:col-span-2">
            <span id={id} className="text-sm font-medium text-secondary">
                Thời gian cư trú{" "}
                <span aria-hidden="true" className="text-brand-tertiary">
                    *
                </span>
            </span>
            <I18nProvider locale="vi-VN">
                <DateRangePicker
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
                    onApply={() => onChange(draft?.start.toString() ?? "", draft?.end.toString() ?? "")}
                    size="md"
                    className="[&_[role=group]>button]:w-full [&_[role=group]>button]:justify-start"
                />
            </I18nProvider>
            {error && (
                // Không dùng HintText: trong Dialog, slot "errorMessage" của react-aria không tồn tại và làm lỗi trang.
                <p id={id + "-error"} className="text-sm text-error-primary">
                    {error}
                </p>
            )}
        </div>
    );
};
