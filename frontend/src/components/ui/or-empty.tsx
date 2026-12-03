import type { ReactNode } from "react";
import { EmptyValue } from "./empty-value";

/** Trả giá trị nếu có (khác rỗng, khác 0 khi `zeroIsEmpty`), ngược lại là `EmptyValue`. */
export const orEmpty = (value: ReactNode, { zeroIsEmpty = false } = {}): ReactNode =>
    value === null || value === undefined || value === "" || value === false || (zeroIsEmpty && value === 0) ? <EmptyValue /> : value;
