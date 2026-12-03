import type { FC } from "react";
import { ArrowRight, Edit05, Plus, Trash01 } from "@untitledui/icons";
import { EmptyValue } from "@/components/ui/empty-value";
import { cx } from "@/utils/cx";
import type { HistoryAction, HistoryDescription } from "../models/residence-history";

const historyDate = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

const ACTIONS: Record<HistoryAction, { verb: string; icon: FC<{ className?: string }>; className: string }> = {
    create: { verb: "Thêm", icon: Plus, className: "text-fg-success-primary" },
    update: { verb: "Cập nhật", icon: Edit05, className: "text-fg-quaternary" },
    delete: { verb: "Xóa", icon: Trash01, className: "text-fg-error-primary" },
};

const Value = ({ value, current }: { value: string; current?: boolean }) =>
    value ? <span className={cx("min-w-0 break-words", current ? "font-medium text-primary" : "text-tertiary line-through")}>{value}</span> : <EmptyValue />;

export interface HistoryListItem {
    id: string;
    at: string;
    description?: HistoryDescription;
}

/** Dòng thời gian thay đổi của một hồ sơ: mỗi mục một icon theo loại thao tác, thay đổi từng trường dạng "cũ → mới". */
export const ResidenceHistoryList = ({ items }: { items: HistoryListItem[] }) => {
    const entries = items.flatMap(({ description, ...entry }) => (description ? [{ ...entry, description }] : []));
    return (
        <ol className="flex flex-col">
            {entries.map(({ id, at, description }, index) => {
                const action = ACTIONS[description.action];
                const last = index === entries.length - 1;
                return (
                    <li key={id} className="relative flex gap-3 pb-5 last:pb-0">
                        {!last && <span aria-hidden="true" className="absolute top-9 bottom-1 left-4 w-px -translate-x-1/2 bg-border-secondary" />}
                        <span
                            className={cx(
                                "flex size-8 shrink-0 items-center justify-center rounded-full bg-primary shadow-xs ring-1 ring-primary ring-inset",
                                action.className,
                            )}
                        >
                            <action.icon className="size-4" aria-hidden="true" />
                        </span>
                        <div className="flex min-w-0 flex-1 flex-col gap-2 pt-1">
                            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                                <p className="text-secondary">
                                    {action.verb} {description.subject} <span className="font-semibold text-primary">{description.name}</span>
                                </p>
                                <time className="shrink-0 text-xs text-quaternary tabular-nums" dateTime={at}>
                                    {historyDate.format(new Date(at))}
                                </time>
                            </div>
                            {description.changes.length > 0 && (
                                <dl className="flex flex-col gap-2 rounded-lg bg-secondary px-3 py-2.5 ring-1 ring-secondary ring-inset">
                                    {description.changes.map((change) => (
                                        <div key={change.label} className="grid gap-x-3 gap-y-0.5 sm:grid-cols-[8rem_1fr]">
                                            <dt className="text-tertiary">{change.label}</dt>
                                            <dd className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                                                <Value value={change.from} />
                                                <ArrowRight className="size-4 shrink-0 text-fg-quaternary" aria-label="thành" />
                                                <Value value={change.to} current />
                                            </dd>
                                        </div>
                                    ))}
                                </dl>
                            )}
                        </div>
                    </li>
                );
            })}
        </ol>
    );
};
