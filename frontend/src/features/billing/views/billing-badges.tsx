import { Send01, SlashCircle01, XCircle } from "@untitledui/icons";
import { StatusBadge, type StatusColor, type StatusIcon } from "@/components/ui/status-badge";
import { NOTICE_STATUSES, type NoticeStatus, ONLINE_PAYMENT_STATUSES, type OnlinePaymentStatus } from "../models/notice.model";

const SEND_STYLES: Record<NoticeStatus, { color: StatusColor; icon: StatusIcon }> = {
    sent: { color: "success", icon: Send01 },
    failed: { color: "error", icon: XCircle },
    skipped: { color: "gray", icon: SlashCircle01 },
};

export const NoticeStatusBadge = ({ status }: { status: NoticeStatus }) => <StatusBadge label={NOTICE_STATUSES[status]} {...SEND_STYLES[status]} />;

const ONLINE_COLORS: Record<OnlinePaymentStatus, StatusColor> = { matched: "success", unmatched: "warning", ignored: "gray" };

export const OnlinePaymentStatusBadge = ({ status }: { status: OnlinePaymentStatus }) => (
    <StatusBadge label={ONLINE_PAYMENT_STATUSES[status]} color={ONLINE_COLORS[status]} />
);

/** Giao dịch đã huỷ / còn hiệu lực. */
export const PaymentValidityBadge = ({ voided }: { voided: boolean }) =>
    voided ? <StatusBadge label="Đã huỷ" color="error" icon={XCircle} /> : <StatusBadge label="Hợp lệ" color="success" />;
