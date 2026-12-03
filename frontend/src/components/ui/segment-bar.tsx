import { Tooltip, TooltipTrigger } from "@/components/untitledui/base/tooltip/tooltip";
import { cx } from "@/utils/cx";

export interface Segment {
    id: string;
    label: string;
    value: number;
    /** Lớp nền của đoạn, ví dụ `bg-utility-green-500`. */
    className: string;
}

/**
 * Thanh tỉ lệ chia đoạn (kiểu stacked bar ngang): mỗi đoạn dài theo tỉ lệ, rê chuột / focus hiện tooltip "nhãn: số (phần trăm)",
 * kèm chú thích (chỉ màu và nhãn, số nằm trong tooltip) bên dưới. Đoạn bằng 0 không vẽ nhưng vẫn có trong chú thích.
 */
export const SegmentBar = ({ title, segments, unit = "" }: { title: string; segments: Segment[]; unit?: string }) => {
    const total = segments.reduce((sum, segment) => sum + segment.value, 0);
    const percent = (value: number) => (total ? Math.round((value / total) * 100) : 0);

    return (
        <div className="flex flex-col gap-3">
            <div className="flex h-6 w-full gap-1" role="group" aria-label={segments.map((s) => `${s.label}: ${s.value}`).join(", ")}>
                {total === 0 ? (
                    <span className="h-full w-full rounded-sm bg-utility-neutral-200" />
                ) : (
                    segments
                        .filter((segment) => segment.value > 0)
                        .map((segment) => (
                            <Tooltip
                                key={segment.id}
                                title={title}
                                description={`${segment.label}: ${segment.value}${unit} (${percent(segment.value)}%)`}
                                delay={0}
                            >
                                <TooltipTrigger
                                    aria-label={`${segment.label}: ${segment.value}`}
                                    className={cx("h-full! min-w-2 rounded-sm transition hover:opacity-80", segment.className)}
                                    style={{ flexGrow: segment.value, flexBasis: 0, width: "auto" }}
                                />
                            </Tooltip>
                        ))
                )}
            </div>
            <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
                {segments.map((segment) => (
                    <li key={segment.id} className="inline-flex items-center gap-1.5 text-tertiary">
                        <span className={cx("size-2.5 shrink-0 rounded-xs", segment.className)} aria-hidden="true" />
                        {segment.label}
                    </li>
                ))}
            </ul>
        </div>
    );
};
