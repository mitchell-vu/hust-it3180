import type { SVGProps } from "react";
import { Car01 } from "@untitledui/icons";
import { BadgeWithIcon } from "@/components/untitledui/base/badges/badges";
import { VEHICLE_TYPES, type VehicleType } from "../models/residence.model";

/** Bộ icon UntitledUI không có xe máy: vẽ theo cùng kiểu nét (24×24, nét 2, bo tròn). */
export const Motorbike = ({ strokeWidth = 2, ...props }: SVGProps<SVGSVGElement>) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...props}>
        <circle cx="5" cy="17" r="3" />
        <circle cx="19" cy="17" r="3" />
        <path d="M19 17 16.5 6H14" />
        <path d="M8 17h5l3.5-6" />
        <path d="M4 11h5l2 3" />
    </svg>
);

export const VEHICLE_ICONS = { motorbike: Motorbike, car: Car01 } as const;

/** Chip loại phương tiện có icon, dùng trong bảng. */
export const VehicleTypeBadge = ({ type }: { type: VehicleType }) => (
    <BadgeWithIcon type="modern" size="sm" color={type === "car" ? "brand" : "gray"} iconLeading={VEHICLE_ICONS[type]}>
        {VEHICLE_TYPES[type]}
    </BadgeWithIcon>
);
