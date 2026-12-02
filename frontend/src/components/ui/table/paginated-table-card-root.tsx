import type { ComponentProps } from "react";
import { PaginationCardAdvanced } from "@/components/untitledui/application/pagination/pagination";
import { TableCard } from "@/components/untitledui/application/table/table";
import { PAGE_SIZES, type Pagination } from "@/core/use-pagination";
import { cx } from "@/utils/cx";

type PaginatedTableCardRootProps = ComponentProps<typeof TableCard.Root> & {
    /** Trạng thái phân trang từ `usePagination` của viewmodel. */
    pagination: Pagination;
};

export const PaginatedTableCardRoot = ({ children, className, pagination, ...props }: PaginatedTableCardRootProps) => {
    return (
        <TableCard.Root
            {...props}
            className={cx("flex flex-col [&>div:has(>table>tbody[data-empty])]:flex [&>div:has(>table>tbody[data-empty])]:grow", className)}
        >
            {children}
            <PaginationCardAdvanced
                page={pagination.page}
                total={pagination.totalPages}
                pageSize={pagination.pageSize}
                pageSizes={PAGE_SIZES}
                onPageChange={pagination.setPage}
                onPageSizeChange={pagination.setPageSize}
            />
        </TableCard.Root>
    );
};
