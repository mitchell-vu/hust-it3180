import { useEffect, useState } from "react";

/** Giá trị chỉ cập nhật sau khi ngừng đổi `delay` ms (ô tìm kiếm gọi API, không gửi request mỗi phím gõ). */
export const useDebouncedValue = <T>(value: T, delay = 300) => {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const timer = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(timer);
    }, [value, delay]);
    return debounced;
};
