import type { FC } from "react";
import { ArrowRight, Edit05, Plus, Trash01 } from "@untitledui/icons";
import { EmptyValue } from "@/components/ui/empty-value";
import { Avatar } from "@/components/untitledui/base/avatar/avatar";
import { cx } from "@/utils/cx";
import { getInitials } from "@/utils/format";
import type { HistoryAction, HistoryDescription } from "../models/residence-history";
import type { ResidenceKind } from "../models/residence.model";

const historyDate = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

const ACTIONS: Record<HistoryAction, { own: string; verb: string; icon: FC<{ className?: string }>; className: string }> = {
    create: { own: "đã tạo hồ sơ", verb: "đã thêm", icon: Plus, className: "bg-success-solid" },
    update: { own: "đã cập nhật", verb: "đã cập nhật", icon: Edit05, className: "bg-brand-solid" },
    delete: { own: "đã xoá hồ sơ", verb: "đã xoá", icon: Trash01, className: "bg-error-solid" },
};

const Value = ({ value, current }: { value: string; current?: boolean }) =>
    value ? <span className={cx("min-w-0 break-words", current ? "font-medium text-primary" : "text-tertiary line-through")}>{value}</span> : <EmptyValue />;

export interface HistoryListItem {
    id: string;
    at: string;
    actorName: string;
    description?: HistoryDescription;
}

/**
 * Dòng thời gian thay đổi của một hồ sơ: ai làm gì, lúc nào, và từng trường "cũ → mới".
 * Không nhắc lại tên hồ sơ đang xem; chỉ ghi rõ khi thay đổi thuộc hồ sơ khác (nhân khẩu trong lịch sử hộ khẩu).
 */
export const ResidenceHistoryList = ({ kind, items }: { kind: ResidenceKind; items: HistoryListItem[] }) => {
    const entries = items.flatMap(({ description, ...entry }) => (description ? [{ ...entry, description }] : []));
    return (
        <ol className="flex flex-col">
            {entries.map(({ id, at, actorName, description }, index) => {
                const action = ACTIONS[description.action];
                const last = index === entries.length - 1;
                const own = description.kind === kind;
                return (
                    <li key={id} className="relative flex gap-3 pb-5 last:pb-0">
                        {!last && <span aria-hidden="true" className="absolute top-11 bottom-1 left-5 w-px -translate-x-1/2 bg-border-secondary" />}
                        <span className="relative h-max shrink-0">
                            <Avatar size="md" initials={actorName ? getInitials(actorName) : "?"} />
                            <span
                                className={cx(
                                    "absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full text-white ring-2 ring-bg-primary",
                                    action.className,
                                )}
                            >
                                <action.icon className="size-3 stroke-[2.5]" aria-hidden="true" />
                            </span>
                        </span>
                        <div className="flex min-w-0 flex-1 flex-col gap-2 pt-0.5">
                            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                                <p className="text-secondary">
                                    <span className="font-semibold text-primary">{actorName || "Tài khoản đã xoá"}</span>{" "}
                                    {own ? (
                                        action.own
                                    ) : (
                                        <>
                                            {action.verb} {description.subject} <span className="font-medium text-primary">{description.name}</span>
                                        </>
                                    )}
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
