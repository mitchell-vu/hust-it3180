import type { FC, ReactNode } from "react";
import { Calendar, CoinsHand, Globe01, MessageTextSquare01, Receipt, User01, XCircle } from "@untitledui/icons";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/untitledui/base/badges/badges";
import { ButtonUtility } from "@/components/untitledui/base/buttons/button-utility";
import { FeaturedIcon } from "@/components/untitledui/foundations/featured-icon/featured-icon";
import { cx } from "@/utils/cx";
import { PAYMENT_SOURCES, type Payment, formatMoney, formatReceiptNo } from "../models/billing.model";

const paymentDate = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

const Meta = ({ icon: Icon, children }: { icon: FC<{ className?: string }>; children: ReactNode }) => (
    <span className="inline-flex min-w-0 items-center gap-1.5">
        <Icon className="size-4 shrink-0 text-fg-quaternary" aria-hidden="true" />
        <span className="min-w-0 break-words">{children}</span>
    </span>
);

interface PaymentListProps {
    title: string;
    payments: Payment[];
    emptyText: string;
    busy?: boolean;
    onReceipt?: (payment: Payment) => void;
    onVoid?: (payment: Payment) => void;
}

/** Danh sách các lần nộp của một căn trong một đợt thu: mỗi lần một thẻ có số tiền, nguồn, người nộp, thời điểm, số biên lai. */
export const PaymentList = ({ title, payments, emptyText, busy, onReceipt, onVoid }: PaymentListProps) => {
    const valid = payments.filter((payment) => !payment.voided);
    const total = valid.reduce((sum, payment) => sum + payment.amount, 0);

    return (
        <section className="flex flex-col gap-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-primary">{title}</h3>
                    <Badge size="sm" color="gray" type="modern">
                        {payments.length}
                    </Badge>
                </div>
                {valid.length > 0 && (
                    <p className="text-tertiary">
                        Tổng hợp lệ <span className="font-semibold text-primary tabular-nums">{formatMoney(total)}</span>
                    </p>
                )}
            </div>
            {payments.length ? (
                <ul className="flex flex-col gap-2">
                    {payments.map((payment) => (
                        <li
                            key={payment.id}
                            className={cx(
                                "flex gap-3 rounded-xl p-3 ring-1 ring-secondary ring-inset",
                                payment.voided ? "bg-secondary" : "bg-primary shadow-xs",
                            )}
                        >
                            <FeaturedIcon
                                icon={payment.voided ? XCircle : payment.source === "online" ? Globe01 : CoinsHand}
                                size="md"
                                theme="light"
                                color={payment.voided ? "gray" : "success"}
                                className="shrink-0"
                            />
                            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className={cx("text-md font-semibold tabular-nums", payment.voided ? "text-tertiary line-through" : "text-primary")}>
                                        {formatMoney(payment.amount)}
                                    </span>
                                    {payment.voided && <StatusBadge label="Đã huỷ" color="error" icon={XCircle} />}
                                </div>
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-tertiary">
                                    <Meta icon={User01}>
                                        <span className="text-secondary">{payment.payer}</span>
                                    </Meta>
                                    <Meta icon={Calendar}>
                                        <time dateTime={payment.at} className="tabular-nums">
                                            {paymentDate.format(new Date(payment.at))}
                                        </time>
                                    </Meta>
                                    <Meta icon={Receipt}>
                                        <span className="tabular-nums">{formatReceiptNo(payment.receiptNo)}</span>
                                    </Meta>
                                    <Meta icon={payment.source === "online" ? Globe01 : CoinsHand}>{PAYMENT_SOURCES[payment.source]}</Meta>
                                </div>
                                {payment.note && (
                                    <div className="text-tertiary">
                                        <Meta icon={MessageTextSquare01}>{payment.note}</Meta>
                                    </div>
                                )}
                                {payment.voided && (
                                    <p className="rounded-lg bg-error-primary px-2.5 py-1.5 text-error-primary">Lý do huỷ: {payment.voided.reason}</p>
                                )}
                            </div>
                            {(onReceipt || (onVoid && !payment.voided)) && (
                                <div className="flex shrink-0 items-start gap-1">
                                    {onReceipt && (
                                        <ButtonUtility
                                            size="xs"
                                            color="tertiary"
                                            icon={Receipt}
                                            tooltip="Xem biên lai"
                                            isDisabled={busy}
                                            onPress={() => onReceipt(payment)}
                                        />
                                    )}
                                    {onVoid && !payment.voided && (
                                        <ButtonUtility
                                            size="xs"
                                            color="tertiary"
                                            icon={XCircle}
                                            tooltip="Huỷ giao dịch"
                                            isDisabled={busy}
                                            onPress={() => onVoid(payment)}
                                            className="hover:text-fg-error-primary"
                                        />
                                    )}
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="rounded-xl border border-dashed border-secondary px-3 py-4 text-center text-tertiary">{emptyText}</p>
            )}
        </section>
    );
};
