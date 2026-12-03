import { useId } from "react";
import { type CalendarDate, getLocalTimeZone, parseDate, today } from "@internationalized/date";
import { Calendar as CalendarIcon } from "@untitledui/icons";
import { Button as AriaButton, DatePicker as AriaDatePicker, Dialog as AriaDialog, Popover as AriaPopover, I18nProvider } from "react-aria-components";
import { Calendar } from "@/components/untitledui/application/date-picker/calendar";
import { Button } from "@/components/untitledui/base/buttons/button";
import { InputDateBase } from "@/components/untitledui/base/input/input-date";
import { Label } from "@/components/untitledui/base/input/label";
import { cx } from "@/utils/cx";

const asDate = (value: string): CalendarDate | null => {
    try {
        return value ? parseDate(value) : null;
    } catch {
        return null;
    }
};

interface DateFieldProps {
    label: string;
    /** Ngày dạng `yyyy-mm-dd`, rỗng = chưa chọn. */
    value: string;
    error?: string;
    /** Gợi ý dưới ô khi không có lỗi. */
    hint?: string;
    disabled?: boolean;
    required?: boolean;
    className?: string;
    onChange: (value: string) => void;
}

/**
 * Ô ngày `dd/mm/yyyy` theo Input Date của UntitledUI: gõ thẳng từng phần ngày / tháng / năm,
 * hoặc bấm nút lịch bên phải để chọn trên Calendar. Trường không bắt buộc có nút "Xóa".
 */
export const DateField = ({ label, value, error, hint, disabled, required, className, onChange }: DateFieldProps) => {
    const messageId = useId();
    const message = error ?? hint;

    return (
        <I18nProvider locale="vi-VN">
            <AriaDatePicker
                className={cx("group flex flex-col gap-1.5", className)}
                aria-describedby={message ? messageId : undefined}
                value={asDate(value)}
                onChange={(next) => onChange(next?.toString() ?? "")}
                isRequired={required}
                isDisabled={disabled}
                isInvalid={!!error}
                // Lỗi hiển thị theo trường từ ViewModel; không để react-aria tự chặn submit.
                validationBehavior="aria"
                shouldForceLeadingZeros
            >
                <div className="flex items-center justify-between gap-2">
                    <Label isRequired={!!required} isInvalid={!!error}>
                        {label}
                    </Label>
                    {!required && value && !disabled && (
                        <Button slot={null} size="sm" color="link-gray" onPress={() => onChange("")} aria-label={`Xóa ${label.toLowerCase()}`}>
                            Xóa
                        </Button>
                    )}
                </div>
                <div className="relative">
                    <InputDateBase size="md" isInvalid={!!error} isDisabled={disabled} className="pr-10" tooltipClassName="right-11" />
                    <AriaButton
                        aria-label="Mở lịch"
                        className="absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-fg-quaternary outline-focus-ring transition duration-100 ease-linear hover:bg-primary_hover hover:text-fg-quaternary_hover focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <CalendarIcon className="size-5" aria-hidden="true" />
                    </AriaButton>
                </div>
                {message && (
                    // Không dùng HintText: trong Dialog, slot "errorMessage" của react-aria không tồn tại và làm lỗi trang.
                    <p id={messageId} className={cx("text-sm", error ? "text-error-primary" : "text-tertiary")}>
                        {message}
                    </p>
                )}
                <AriaPopover
                    offset={8}
                    placement="bottom end"
                    className={({ isEntering, isExiting }) =>
                        cx(
                            "z-60 origin-(--trigger-anchor-point) will-change-transform",
                            isEntering &&
                                "duration-150 ease-out animate-in fade-in placement-top:slide-in-from-bottom-0.5 placement-bottom:slide-in-from-top-0.5",
                            isExiting &&
                                "duration-100 ease-in animate-out fade-out placement-top:slide-out-to-bottom-0.5 placement-bottom:slide-out-to-top-0.5",
                        )
                    }
                >
                    <AriaDialog aria-label={label} className="rounded-2xl bg-primary px-6 py-5 shadow-xl ring ring-secondary_alt outline-hidden">
                        {/* Ô gõ ngày đã có ở trên nên lịch không cần ô nhập riêng. */}
                        <Calendar highlightedDates={[today(getLocalTimeZone())]}>
                            <></>
                        </Calendar>
                    </AriaDialog>
                </AriaPopover>
            </AriaDatePicker>
        </I18nProvider>
    );
};
