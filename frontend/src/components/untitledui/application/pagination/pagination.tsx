import { ChevronLeft, ChevronLeftDouble, ChevronRight, ChevronRightDouble } from "@untitledui/icons";
import { Button } from "@/components/untitledui/base/buttons/button";
import { InputBase } from "@/components/untitledui/base/input/input";
import { Select } from "@/components/untitledui/base/select/select";

interface PaginationCardAdvancedProps {
    page: number;
    total: number;
    pageSize: number;
}

const pageSizes = [10, 25, 50, 100].map((size) => ({ id: size, label: String(size) }));

// [BlueMoon] Use the Card advanced layout with Vietnamese labels and disabled controls until pagination is wired.
export const PaginationCardAdvanced = ({ page, total, pageSize }: PaginationCardAdvancedProps) => (
    <nav aria-label="Phân trang" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-secondary px-4 py-3 md:px-6 md:pb-4">
        <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-sm font-medium whitespace-nowrap text-fg-secondary">
                Trang
                <InputBase
                    aria-label="Số trang"
                    size="sm"
                    value={String(page)}
                    isDisabled
                    wrapperClassName="w-10"
                    inputClassName="px-1 text-center tabular-nums"
                />
                / {total}
            </div>
            <span aria-hidden="true" className="h-4 w-px bg-border-primary" />
            <div className="flex items-center gap-2">
                <span className="text-sm font-medium whitespace-nowrap text-secondary">Dòng mỗi trang</span>
                <Select aria-label="Dòng mỗi trang" value={pageSize} size="sm" items={pageSizes} isDisabled>
                    {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                </Select>
            </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
            <div className="flex gap-2">
                <Button aria-label="Trang đầu" iconLeading={ChevronLeftDouble} color="secondary" size="sm" isDisabled />
                <Button aria-label="Trang trước" iconLeading={ChevronLeft} color="secondary" size="sm" isDisabled />
            </div>
            <span aria-current="page" className="flex size-9 items-center justify-center rounded-lg bg-secondary text-sm font-semibold text-secondary">
                {page}
            </span>
            <div className="flex gap-2">
                <Button aria-label="Trang cuối" iconLeading={ChevronRightDouble} color="secondary" size="sm" isDisabled />
                <Button aria-label="Trang sau" iconLeading={ChevronRight} color="secondary" size="sm" isDisabled />
            </div>
        </div>
    </nav>
);
