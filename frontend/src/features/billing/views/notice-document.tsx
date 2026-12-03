import type { ReactNode } from "react";
import { InlineMeta } from "@/components/ui/inline-meta";
import { BadgeWithDot } from "@/components/untitledui/base/badges/badges";
import { cx } from "@/utils/cx";
import { FEE_TYPES, formatDate, formatMoney, formatPeriod } from "../models/billing.model";
import { type FeeNotices, type NoticeItem, qrImageSrc } from "../models/notice.model";

const Line = ({ label, children, className }: { label: string; children: ReactNode; className?: string }) => (
    <div className={cx("grid grid-cols-[7.5rem_1fr] items-baseline gap-3", className)}>
        <dt className="text-tertiary">{label}</dt>
        <dd className="min-w-0 font-medium break-words text-primary">{children}</dd>
    </div>
);

const SectionTitle = ({ children }: { children: ReactNode }) => <h3 className="text-xs font-semibold tracking-wide text-quaternary uppercase">{children}</h3>;

/** Phiếu thông báo thu phí của một căn (UC-18), kèm mã VietQR nếu đã cấu hình tài khoản nhận (UC-25). */
export const NoticeDocument = ({ notices, item }: { notices: FeeNotices; item: NoticeItem }) => {
    const { fee, bank } = notices;
    return (
        <article className="flex flex-col gap-6 text-sm print:gap-4">
            <header className="flex flex-col items-center gap-1 text-center">
                <p className="text-xs font-semibold tracking-wide text-tertiary uppercase">Ban quản trị chung cư BlueMoon</p>
                <h2 className="text-xl font-bold text-primary uppercase">{item.overdue ? "Thông báo nhắc nộp phí" : "Thông báo thu phí"}</h2>
                <InlineMeta className="justify-center text-tertiary" items={[fee.name, `Kỳ ${formatPeriod(fee.period)}`]} />
            </header>

            <div className={cx("grid gap-6 print:gap-4", bank && "sm:grid-cols-[minmax(0,1fr)_16rem]")}>
                <div className="flex flex-col gap-5 print:gap-3">
                    <section className="flex flex-col gap-3">
                        <SectionTitle>Thông tin căn hộ</SectionTitle>
                        <dl className="flex flex-col gap-2">
                            <Line label="Kính gửi">{item.headName || item.owner || `Hộ căn ${item.apartmentCode}`}</Line>
                            <Line label="Căn hộ">{item.apartmentCode}</Line>
                            {item.householdCode && <Line label="Hộ khẩu">{item.householdCode}</Line>}
                            <Line label="Khoản thu">{FEE_TYPES[fee.type]}</Line>
                            <Line label="Hạn nộp">
                                <span className="inline-flex flex-wrap items-center gap-2">
                                    {formatDate(fee.dueDate)}
                                    {item.overdue && (
                                        <BadgeWithDot type="modern" size="sm" color="error">
                                            Đã quá hạn
                                        </BadgeWithDot>
                                    )}
                                </span>
                            </Line>
                        </dl>
                    </section>

                    <section className="flex flex-col gap-3 rounded-xl bg-secondary p-4 ring-1 ring-secondary ring-inset">
                        <dl className="flex flex-col gap-2">
                            <div className="flex items-baseline justify-between gap-3">
                                <dt className="text-tertiary">Phải nộp</dt>
                                <dd className="font-medium text-primary tabular-nums">{formatMoney(item.due)}</dd>
                            </div>
                            <div className="flex items-baseline justify-between gap-3">
                                <dt className="text-tertiary">Đã nộp</dt>
                                <dd className="font-medium text-primary tabular-nums">{formatMoney(item.paid)}</dd>
                            </div>
                            <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-secondary pt-3">
                                <dt className="font-semibold text-primary">Còn phải nộp</dt>
                                <dd className="text-display-xs font-semibold text-primary tabular-nums">{formatMoney(item.remaining)}</dd>
                            </div>
                        </dl>
                    </section>
                </div>

                {bank && (
                    <section className="flex flex-col gap-4 rounded-xl p-4 ring-1 ring-secondary ring-inset">
                        <SectionTitle>Chuyển khoản</SectionTitle>
                        {item.qr && (
                            <figure className="flex flex-col items-center gap-2">
                                <img
                                    src={qrImageSrc(item.qr.svg)}
                                    alt={`Mã VietQR căn ${item.apartmentCode}`}
                                    className="size-44 rounded-lg bg-white p-2 ring-1 ring-secondary print:size-36"
                                />
                                <figcaption className="text-xs text-tertiary">Quét bằng ứng dụng ngân hàng</figcaption>
                            </figure>
                        )}
                        <dl className="flex flex-col gap-2.5">
                            <div>
                                <dt className="text-xs text-tertiary">Ngân hàng</dt>
                                <dd className="font-medium text-primary">{bank.bankName}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-tertiary">Số tài khoản</dt>
                                <dd className="font-medium text-primary tabular-nums">{bank.accountNo}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-tertiary">Chủ tài khoản</dt>
                                <dd className="font-medium break-words text-primary">{bank.accountName}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-tertiary">Nội dung</dt>
                                <dd className="font-mono font-medium break-all text-primary">{item.transferContent}</dd>
                            </div>
                        </dl>
                    </section>
                )}
            </div>

            <p className="text-xs text-tertiary">
                {bank
                    ? "Vui lòng giữ nguyên nội dung chuyển khoản để hệ thống tự ghi nhận. Có thể nộp tiền mặt tại văn phòng Ban quản trị."
                    : "Vui lòng nộp tại văn phòng Ban quản trị trước hạn nộp."}
            </p>
        </article>
    );
};
