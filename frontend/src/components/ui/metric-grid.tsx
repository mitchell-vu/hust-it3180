import type { ComponentProps, ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton/skeleton";
import { TableCard } from "@/components/untitledui/application/table/table";
import { FeaturedIcon } from "@/components/untitledui/foundations/featured-icon/featured-icon";
import { formatNumber } from "@/utils/format";

interface Metric {
    label: string;
    /** Bỏ trống khi ô chỉ có biểu đồ. */
    value?: string | number;
    icon: NonNullable<ComponentProps<typeof FeaturedIcon>["icon"]>;
    /** Thông tin phụ cạnh số liệu (ví dụ badge "2 căn quá hạn"), để gộp chỉ số liên quan vào cùng một ô. */
    hint?: ReactNode;
    /** Biểu đồ nhỏ dưới số liệu (ví dụ thanh tỉ lệ căn đã nộp / chưa nộp). */
    chart?: ReactNode;
}

/** `loading`: giữ nguyên icon và nhãn, thay số liệu (và biểu đồ) bằng skeleton cùng kích thước. */
export const MetricGrid = ({ metrics, loading }: { metrics: Metric[]; loading?: boolean }) => (
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ label, value, icon, hint, chart }) => (
            <TableCard.Root key={label} className="ring-inset">
                <div className="flex flex-col gap-4 px-4 py-5 md:gap-5 md:px-5">
                    <FeaturedIcon icon={icon} size="lg" color="gray" theme="modern" />
                    <div className="flex flex-col gap-2">
                        <dt className="text-sm font-semibold text-tertiary">{label}</dt>
                        {loading ? (
                            chart ? (
                                <dd className="mt-1 flex flex-col gap-3">
                                    <Skeleton className="h-6 w-full rounded-sm" />
                                    <Skeleton className="h-3.5 w-48 max-w-full" />
                                </dd>
                            ) : (
                                <dd>
                                    <Skeleton className="h-9.5 w-44 max-w-full" />
                                </dd>
                            )
                        ) : (
                            (value !== undefined || hint) && (
                                <dd className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                    <span className="text-display-sm font-semibold break-words text-primary tabular-nums">
                                        {typeof value === "number" ? formatNumber(value) : value}
                                    </span>
                                    {hint}
                                </dd>
                            )
                        )}
                        {!loading && chart && <dd className="mt-1">{chart}</dd>}
                    </div>
                </div>
            </TableCard.Root>
        ))}
    </dl>
);
