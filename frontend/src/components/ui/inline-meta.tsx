import { Fragment, type ReactNode } from "react";
import { cx } from "@/utils/cx";

/** Các mẩu thông tin trên một dòng, ngăn cách bằng vạch dọc mảnh (thay cho dấu "·"). Bỏ qua mục rỗng. */
export const InlineMeta = ({ items, className }: { items: ReactNode[]; className?: string }) => {
    const visible = items.filter((item) => item !== null && item !== undefined && item !== false && item !== "");
    return (
        <span className={cx("inline-flex flex-wrap items-center gap-x-2 gap-y-0.5", className)}>
            {visible.map((item, index) => (
                <Fragment key={index}>
                    {index > 0 && <span aria-hidden="true" className="h-3 w-px shrink-0 bg-border-primary" />}
                    <span>{item}</span>
                </Fragment>
            ))}
        </span>
    );
};
