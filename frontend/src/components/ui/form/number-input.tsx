import { Input, type InputProps } from "@/components/untitledui/base/input/input";
import { formatNumberInput, parseNumberInput } from "@/utils/format";
import { useFormattedCaret } from "./use-formatted-caret";

interface NumberInputProps extends Omit<InputProps, "value" | "onChange" | "inputMode" | "type" | "ref"> {
    /** Giá trị thô: chỉ chữ số, có thể kèm "." thập phân ("111111111.1"). Model vẫn đọc bằng `Number(value)`. */
    value: string;
    onChange: (value: string) => void;
    /** Cho phép phần thập phân (gõ "," hoặc "."). Mặc định chỉ số nguyên. */
    decimal?: boolean;
}

const SIGNIFICANT = /[\d,]/;

/** Ô nhập số tự định dạng khi gõ: 111111111,1 → 111.111.111,1. Giữ con trỏ đúng chỗ khi dấu chấm được chèn / bỏ. */
export const NumberInput = ({ value, onChange, decimal, ...props }: NumberInputProps) => {
    const { ref, readCaret, remember } = useFormattedCaret(SIGNIFICANT);
    const display = formatNumberInput(value);

    const handleChange = (next: string) => {
        const caret = readCaret() ?? next.length;
        // Gõ / dán "." theo thói quen bàn phím Anh ("1234.56", "1.234."): dấu chấm hàng nghìn luôn có ít nhất 3 chữ số theo sau
        // (gõ chèn giữa số có thể thành 4), nên dấu chấm cuối cùng không như vậy là dấu thập phân (khi chưa có phẩy).
        if (decimal && next.length > display.length && !next.includes(",")) {
            const match = [...next.matchAll(/\.(?!\d{3})/g)].pop();
            if (match?.index !== undefined) next = next.slice(0, match.index) + "," + next.slice(match.index + 1);
        }
        // Xoá lùi đúng vào dấu chấm hàng nghìn: xoá luôn chữ số đứng trước, không thì dấu chấm cứ hiện lại.
        let target = caret;
        if (next.length === display.length - 1 && display[caret] === "." && caret > 0) {
            next = next.slice(0, caret - 1) + next.slice(caret);
            target = caret - 1;
        }
        remember(next, target);
        onChange(parseNumberInput(next, !!decimal));
    };

    return <Input {...props} ref={ref} inputMode={decimal ? "decimal" : "numeric"} value={display} onChange={handleChange} />;
};
