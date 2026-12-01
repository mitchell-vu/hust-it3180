import { Badge } from "@/components/untitledui/base/badges/badges";
import { ROLE_LABELS, type UserRole } from "../../models/permission.model";

const ROLE_COLORS = {
    admin: "brand",
    manager: "blue",
    accountant: "success",
} as const satisfies Record<UserRole, string>;

/** Nhãn vai trò có màu riêng cho từng vai trò. */
export const RoleBadge = ({ role, size = "sm" }: { role: UserRole; size?: "sm" | "md" }) => (
    <Badge type="pill-color" color={ROLE_COLORS[role]} size={size}>
        {ROLE_LABELS[role]}
    </Badge>
);
