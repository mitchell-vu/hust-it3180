import { BillingSelect } from "./billing-select";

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
