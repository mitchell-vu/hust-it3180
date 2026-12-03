import type { ReactNode } from "react";
import { formatNumber } from "@/utils/format";
import { EmptyValue } from "./empty-value";

/** Trả giá trị nếu có (khác rỗng, khác 0 khi `zeroIsEmpty`; số được định dạng kiểu Việt Nam), ngược lại là `EmptyValue`. */
export const orEmpty = (value: ReactNode, { zeroIsEmpty = false } = {}): ReactNode =>
    value === null || value === undefined || value === "" || value === false || (zeroIsEmpty && value === 0) ? (
        <EmptyValue />
    ) : typeof value === "number" ? (
        formatNumber(value)
    ) : (
        value
    );
