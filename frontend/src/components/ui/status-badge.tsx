import type { FC, ReactNode } from "react";
import { AlertCircle, CheckCircle, Clock, MinusCircle, XCircle } from "@untitledui/icons";
import type { BadgeColors } from "@/components/untitledui/base/badges/badge-types";
import { BadgeWithIcon } from "@/components/untitledui/base/badges/badges";
import { cx } from "@/utils/cx";

export type StatusColor = BadgeColors;
export type StatusIcon = FC<{ className?: string }>;

/** Icon mặc định theo màu: xanh = xong, vàng = đang chờ, đỏ = có vấn đề, xám = chưa có / không áp dụng. */
const DEFAULT_ICONS: Partial<Record<StatusColor, StatusIcon>> = {
    success: CheckCircle,
    warning: Clock,
    error: AlertCircle,
    gray: MinusCircle,
};

/**
 * Badge của UntitledUI cố định icon 12px, quá nhỏ ở cỡ lg: bọc icon để ghi đè 16px.
 * Cache theo icon để mỗi icon chỉ có một component (không tạo lại mỗi lần render).
 */
const largeIcons = new WeakMap<StatusIcon, StatusIcon>();
const largeIcon = (Icon: StatusIcon) => {
    let wrapped = largeIcons.get(Icon);
    if (!wrapped) {
        wrapped = ({ className }) => <Icon className={cx(className, "size-4 stroke-2")} />;
        largeIcons.set(Icon, wrapped);
    }
    return wrapped;
};

export interface StatusStyle {
    label: ReactNode;
    color: StatusColor;
    icon?: StatusIcon;
}

/** Trạng thái dạng badge có màu và icon (pill màu của UntitledUI). Không truyền icon thì lấy theo màu. */
export const StatusBadge = ({ label, color, icon, size = "lg" }: StatusStyle & { size?: "sm" | "md" | "lg" }) => {
    const Icon = icon ?? DEFAULT_ICONS[color] ?? XCircle;
    return (
        <BadgeWithIcon
            type="pill-color"
            size={size}
            color={color}
            iconLeading={size === "lg" ? largeIcon(Icon) : Icon}
            className={cx("whitespace-nowrap", size === "lg" && "gap-1.5")}
        >
            {label}
        </BadgeWithIcon>
    );
};
