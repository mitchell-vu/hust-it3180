import type { ReactNode } from "react";
import { FEE_TYPES, formatDate, formatMoney, formatPeriod } from "../models/billing.model";
import { type FeeNotices, type NoticeItem, qrImageSrc } from "../models/notice.model";

const Line = ({ label, children }: { label: string; children: ReactNode }) => (
    <div className="grid grid-cols-[8rem_1fr] gap-2 py-0.5">
        <dt className="text-tertiary">{label}</dt>
        <dd className="font-medium text-primary">{children}</dd>
    </div>
);

/** Phiếu thông báo thu phí của một căn (UC-18), kèm mã VietQR nếu đã cấu hình tài khoản nhận (UC-25). */
export const NoticeDocument = ({ notices, item }: { notices: FeeNotices; item: NoticeItem }) => {
    const { fee, bank } = notices;
    return (
        <article className="text-sm">
            <header className="text-center">
                <p className="text-xs font-semibold tracking-wide text-tertiary uppercase">Ban quản trị chung cư BlueMoon</p>
                <h2 className="mt-1 text-lg font-bold text-primary uppercase">{item.overdue ? "Thông báo nhắc nộp phí" : "Thông báo thu phí"}</h2>
                <p className="text-tertiary">
                    {fee.name} · kỳ {formatPeriod(fee.period)}
                </p>
            </header>
            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start">
                <dl className="min-w-0 flex-1">
                    <Line label="Kính gửi">{item.headName || item.owner || `Hộ căn ${item.apartmentCode}`}</Line>
                    <Line label="Căn hộ">
                        {item.apartmentCode}
                        {item.householdCode && ` · hộ khẩu ${item.householdCode}`}
                    </Line>
                    <Line label="Khoản thu">{FEE_TYPES[fee.type]}</Line>
                    <Line label="Phải nộp">{formatMoney(item.due)}</Line>
                    <Line label="Đã nộp">{formatMoney(item.paid)}</Line>
                    <Line label="Còn phải nộp">
                        <span className="text-md font-semibold">{formatMoney(item.remaining)}</span>
                    </Line>
                    <Line label="Hạn nộp">
                        {formatDate(fee.dueDate)}
                        {item.overdue && <span className="text-error-primary"> · đã quá hạn</span>}
                    </Line>
                    {bank && (
                        <>
                            <Line label="Chuyển khoản tới">
                                {bank.accountNo} · {bank.accountName} · {bank.bankName}
                            </Line>
                            <Line label="Nội dung">
                                <span className="font-mono">{item.transferContent}</span>
                            </Line>
                        </>
                    )}
                </dl>
                {item.qr && (
                    <figure className="flex shrink-0 flex-col items-center gap-1 self-center">
                        <img src={qrImageSrc(item.qr.svg)} alt={`Mã VietQR căn ${item.apartmentCode}`} className="size-36" />
                        <figcaption className="text-xs text-tertiary">Quét bằng ứng dụng ngân hàng</figcaption>
                    </figure>
                )}
            </div>
            <p className="mt-4 text-xs text-tertiary">
                {bank
                    ? "Vui lòng giữ nguyên nội dung chuyển khoản để hệ thống tự ghi nhận. Có thể nộp tiền mặt tại văn phòng Ban quản trị."
                    : "Vui lòng nộp tại văn phòng Ban quản trị trước hạn nộp."}
            </p>
        </article>
    );
};
