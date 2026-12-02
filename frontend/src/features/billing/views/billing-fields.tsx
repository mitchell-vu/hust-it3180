import { useId, useState } from "react";
import { type CalendarDate, parseDate } from "@internationalized/date";
import { type DateValue, I18nProvider } from "react-aria-components";
import { DatePicker } from "@/components/untitledui/application/date-picker/date-picker";
import { BillingSelect } from "./billing-select";

const asDate = (value: string): CalendarDate | null => {
    try {
        return value ? parseDate(value) : null;
    } catch {
        return null;
    }
};

interface DateFieldProps {
    label: string;
    value: string;
    error?: string;
    disabled?: boolean;
    onChange: (value: string) => void;
}

/** Chọn một ngày (`yyyy-mm-dd`) bằng Date Picker của UntitledUI; chỉ áp dụng khi bấm "Chọn". */
export const BillingDateField = ({ label, value, error, disabled, onChange }: DateFieldProps) => {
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
                // Không dùng HintText: trong Dialog, slot "errorMessage" của react-aria không tồn tại và làm lỗi trang.
                <p id={id + "-error"} className="text-sm text-error-primary">
                    {error}
                </p>
            )}
        </div>
    );
};

const MONTHS = Array.from({ length: 12 }, (_, index) => {
    const month = String(index + 1).padStart(2, "0");
    return { id: month, label: "Tháng " + (index + 1) };
});

interface PeriodFieldProps {
    value: string;
    error?: string;
    disabled?: boolean;
    onChange: (value: string) => void;
}

/** Kỳ thu `yyyy-mm` chọn bằng hai ô Tháng / Năm thay cho ô gõ tay. */
export const BillingPeriodField = ({ value, error, disabled, onChange }: PeriodFieldProps) => {
    const [year = "", month = ""] = value.split("-");
    const current = new Date().getFullYear();
    const years = Array.from(new Set([current - 1, current, current + 1, Number(year) || current]))
        .sort()
        .map((item) => ({ id: String(item), label: "Năm " + item }));

    return (
        <div className="grid grid-cols-2 gap-3">
            <BillingSelect
                label="Kỳ thu"
                items={MONTHS}
                value={month}
                disabled={disabled}
                error={error}
                onChange={(next) => onChange(`${year || current}-${next}`)}
            />
            <BillingSelect label="Năm" items={years} value={year} disabled={disabled} onChange={(next) => onChange(`${next}-${month || "01"}`)} />
        </div>
    );
};
