import { Minus } from "@untitledui/icons";

/** Ô bảng trống / chưa có dữ liệu: icon gạch ngang màu nhạt thay cho chữ "—" hay "Chưa có". */
export const EmptyValue = ({ label = "Trống" }: { label?: string }) => (
    <span role="img" aria-label={label} className="inline-flex align-middle">
        <Minus className="size-4 text-fg-quaternary" aria-hidden="true" />
    </span>
);
