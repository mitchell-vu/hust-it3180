import { ArrowLeft, ArrowRight } from "@untitledui/icons";
import { Button } from "@/components/untitledui/base/buttons/button";

interface PaginationCardMinimalProps {
    page: number;
    total: number;
    onPageChange?: (page: number) => void;
}

// [BlueMoon] Retain the centered card variant, localize labels, and keep controls disabled until wired.
export const PaginationCardMinimal = ({ page, total, onPageChange }: PaginationCardMinimalProps) => (
    <nav aria-label="Phân trang" className="flex items-center justify-between gap-3 border-t border-secondary px-4 py-3 md:px-6 md:pb-4">
        <Button
            aria-label="Trang trước"
            iconLeading={ArrowLeft}
            color="secondary"
            size="sm"
            isDisabled={!onPageChange || page <= 1}
            onPress={() => onPageChange?.(page - 1)}
        >
            <span className="hidden sm:inline">Trang trước</span>
        </Button>
        <span className="text-sm font-medium text-fg-secondary">
            Trang {page} / {total}
        </span>
        <Button
            aria-label="Trang sau"
            iconTrailing={ArrowRight}
            color="secondary"
            size="sm"
            isDisabled={!onPageChange || page >= total}
            onPress={() => onPageChange?.(page + 1)}
        >
            <span className="hidden sm:inline">Trang sau</span>
        </Button>
    </nav>
);
