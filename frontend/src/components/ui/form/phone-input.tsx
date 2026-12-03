import { Input, type InputProps } from "@/components/untitledui/base/input/input";
import { formatPhoneInput, parsePhoneInput } from "@/utils/format";
import { useFormattedCaret } from "./use-formatted-caret";

interface PhoneInputProps extends Omit<InputProps, "value" | "onChange" | "inputMode" | "type" | "ref"> {
    /** Giá trị thô: chỉ chữ số, có thể bắt đầu bằng "+" ("0988000001", "+84988000001"). */
    value: string;
    onChange: (value: string) => void;
}

const SIGNIFICANT = /[\d+]/;

/** Ô nhập số điện thoại tự tách nhóm khi gõ, giống cách hiển thị trong bảng: 0988000001 → 0988 000 001. */
export const PhoneInput = ({ value, onChange, ...props }: PhoneInputProps) => {
    const { ref, readCaret, remember } = useFormattedCaret(SIGNIFICANT);
    const display = formatPhoneInput(parsePhoneInput(value));

    const handleChange = (next: string) => {
        const caret = readCaret() ?? next.length;
        // Xoá lùi đúng vào khoảng trắng tách nhóm: xoá luôn chữ số đứng trước.
        let target = caret;
        if (next.length === display.length - 1 && display[caret] === " " && caret > 0) {
            next = next.slice(0, caret - 1) + next.slice(caret);
            target = caret - 1;
        }
        remember(next, target);
        onChange(parsePhoneInput(next));
    };

    return <Input {...props} ref={ref} type="tel" inputMode="tel" autoComplete="tel" value={display} onChange={handleChange} />;
};
