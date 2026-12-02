import { useState } from "react";
import { ChevronLeft, ChevronLeftDouble, ChevronRight, ChevronRightDouble } from "@untitledui/icons";
import { Button } from "@/components/untitledui/base/buttons/button";
import { InputBase } from "@/components/untitledui/base/input/input";
import { Select } from "@/components/untitledui/base/select/select";
import { cx } from "@/utils/cx";

/** Dãy số trang: hiện hết khi ≤ 7 trang, ngược lại giữ trang đầu, cuối và hai bên trang hiện tại, phần còn lại thay bằng "…". */
const getPageItems = (page: number, total: number): (number | "gap")[] => {
    if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
    let start = Math.max(2, Math.min(page - 1, total - 4));
    let end = Math.min(total - 1, Math.max(page + 1, 5));
    // "…" chỉ thay cho từ hai trang trở lên; nếu chỉ thiếu một trang thì hiện luôn trang đó.
    if (start === 3) start = 2;
    if (end === total - 2) end = total - 1;
    const middle = Array.from({ length: end - start + 1 }, (_, index) => start + index);
    return [1, ...(start > 2 ? ["gap" as const] : []), ...middle, ...(end < total - 1 ? ["gap" as const] : []), total];
};

interface PaginationCardAdvancedProps {
    page: number;
    total: number;
    pageSize: number;
    pageSizes?: readonly number[];
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
}

// [BlueMoon] Card advanced layout with Vietnamese labels, wired to page / page-size handlers.
export const PaginationCardAdvanced = ({
    page,
    total,
    pageSize,
    pageSizes = [10, 25, 50, 100],
    onPageChange,
    onPageSizeChange,
}: PaginationCardAdvancedProps) => {
    // Ô số trang cho gõ tự do; chỉ áp dụng khi nhấn Enter hoặc rời ô.
    const [draft, setDraft] = useState<string>();
    const commit = () => {
        if (draft === undefined) return;
        const next = Number(draft);
        if (Number.isInteger(next)) onPageChange(Math.min(Math.max(next, 1), total));
        setDraft(undefined);
    };
    const isFirst = page <= 1;
    const isLast = page >= total;

    return (
        <nav
            aria-label="Phân trang"
            className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-secondary px-4 py-3 md:px-6 md:pb-4"
        >
            <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 text-sm font-medium whitespace-nowrap text-fg-secondary">
                    Trang
                    <InputBase
                        aria-label="Số trang"
                        size="sm"
                        inputMode="numeric"
                        value={draft ?? String(page)}
                        onChange={(event) => setDraft(event.target.value)}
                        onBlur={commit}
                        onKeyDown={(event) => {
                            if (event.key === "Enter") commit();
                            if (event.key === "Escape") setDraft(undefined);
                        }}
                        isDisabled={total <= 1}
                        wrapperClassName="w-10"
                        inputClassName="px-1 text-center tabular-nums"
                    />
                    / {total}
                </div>
                <span aria-hidden="true" className="h-4 w-px bg-border-primary" />
                <div className="flex items-center gap-2">
                    <span className="text-sm font-medium whitespace-nowrap text-secondary">Dòng mỗi trang</span>
                    <Select
                        aria-label="Dòng mỗi trang"
                        value={pageSize}
                        size="sm"
                        items={pageSizes.map((size) => ({ id: size, label: String(size) }))}
                        onChange={(key) => key != null && onPageSizeChange(Number(key))}
                    >
                        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                    </Select>
                </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
                <div className="flex gap-2">
                    <Button
                        aria-label="Trang đầu"
                        iconLeading={ChevronLeftDouble}
                        color="secondary"
                        size="sm"
                        isDisabled={isFirst}
                        onPress={() => onPageChange(1)}
                    />
                    <Button
                        aria-label="Trang trước"
                        iconLeading={ChevronLeft}
                        color="secondary"
                        size="sm"
                        isDisabled={isFirst}
                        onPress={() => onPageChange(page - 1)}
                    />
                </div>
                <div className="flex gap-0.5">
                    {getPageItems(page, total).map((item, index) =>
                        item === "gap" ? (
                            <span key={`gap-${index}`} aria-hidden="true" className="flex size-9 items-center justify-center text-sm text-tertiary">
                                …
                            </span>
                        ) : (
                            <button
                                key={item}
                                type="button"
                                aria-label={`Trang ${item}`}
                                aria-current={item === page ? "page" : undefined}
                                onClick={() => onPageChange(item)}
                                className={cx(
                                    "flex size-9 cursor-pointer items-center justify-center rounded-lg text-sm font-medium tabular-nums outline-focus-ring transition duration-100 ease-linear focus-visible:outline-2 focus-visible:outline-offset-2",
                                    item === page ? "bg-secondary font-semibold text-secondary" : "text-quaternary hover:bg-primary_hover hover:text-secondary",
                                )}
                            >
                                {item}
                            </button>
                        ),
                    )}
                </div>
                <div className="flex gap-2">
                    <Button
                        aria-label="Trang sau"
                        iconLeading={ChevronRight}
                        color="secondary"
                        size="sm"
                        isDisabled={isLast}
                        onPress={() => onPageChange(page + 1)}
                    />
                    <Button
                        aria-label="Trang cuối"
                        iconLeading={ChevronRightDouble}
                        color="secondary"
                        size="sm"
                        isDisabled={isLast}
                        onPress={() => onPageChange(total)}
                    />
                </div>
            </div>
        </nav>
    );
};
