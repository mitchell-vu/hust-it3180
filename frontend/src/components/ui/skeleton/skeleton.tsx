import type { ComponentProps } from "react";
import { cx } from "@/utils/cx";

/**
 * Khối giữ chỗ khi đang tải dữ liệu. API giống shadcn/ui: kích thước và hình dạng do `className` quyết định,
 * màu lấy từ token UntitledUI (`bg-quaternary`) nên tự đổi theo giao diện sáng / tối.
 *
 * @example
 * <Skeleton className="h-4 w-48" />            // một dòng chữ
 * <Skeleton className="size-10 rounded-full" /> // avatar
 */
export const Skeleton = ({ className, ...props }: ComponentProps<"div">) => (
    <div data-slot="skeleton" aria-hidden className={cx("animate-pulse rounded-md bg-quaternary", className)} {...props} />
);
