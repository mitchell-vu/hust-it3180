import { useLayoutEffect, useRef } from "react";

/** Số ký tự có nghĩa (khớp `significant`) đứng trước vị trí con trỏ. */
const countBefore = (text: string, caret: number, significant: RegExp) => [...text.slice(0, caret)].filter((char) => significant.test(char)).length;

/** Vị trí ngay sau ký tự có nghĩa thứ `count` trong `text`. */
const positionAfter = (text: string, count: number, significant: RegExp) => {
    if (count === 0) return 0;
    let seen = 0;
    for (let i = 0; i < text.length; i++) {
        if (significant.test(text[i]) && ++seen === count) return i + 1;
    }
    return text.length;
};

/**
 * Giữ con trỏ đúng chỗ cho ô nhập tự chèn ký tự định dạng (dấu chấm hàng nghìn, khoảng trắng số điện thoại):
 * trước khi đổi giá trị gọi `remember(text, caret)`, sau khi render lại con trỏ được đặt sau cùng số ký tự có nghĩa.
 */
export const useFormattedCaret = (significant: RegExp) => {
    const ref = useRef<HTMLInputElement>(null);
    const pending = useRef<number | null>(null);

    useLayoutEffect(() => {
        const input = ref.current;
        if (pending.current === null || !input || document.activeElement !== input) return;
        const position = positionAfter(input.value, pending.current, significant);
        input.setSelectionRange(position, position);
        pending.current = null;
    });

    return {
        ref,
        readCaret: () => ref.current?.selectionStart ?? null,
        remember: (text: string, caret: number) => {
            pending.current = countBefore(text, caret, significant);
        },
    };
};
