import { CheckCircle, Flag01, Home03, Key01, LogOut04, MinusCircle, PauseCircle, UserCheck01 } from "@untitledui/icons";
import { StatusBadge, type StatusColor, type StatusIcon } from "@/components/ui/status-badge";
import { APARTMENT_STATUSES, RESIDENT_STATUSES } from "../models/residence.model";

type Style = { color: StatusColor; icon: StatusIcon };

const APARTMENT_STYLES: Record<keyof typeof APARTMENT_STATUSES, Style> = {
    occupied: { color: "success", icon: Home03 },
    rented: { color: "blue", icon: Key01 },
    vacant: { color: "gray", icon: MinusCircle },
};

export const ApartmentStatusBadge = ({ status }: { status: keyof typeof APARTMENT_STATUSES }) => (
    <StatusBadge label={APARTMENT_STATUSES[status]} {...APARTMENT_STYLES[status]} />
);

const RESIDENT_STYLES: Record<keyof typeof RESIDENT_STATUSES, Style> = {
    active: { color: "success", icon: UserCheck01 },
    moved: { color: "warning", icon: LogOut04 },
    deceased: { color: "gray", icon: Flag01 },
};

export const ResidentStatusBadge = ({ status }: { status: keyof typeof RESIDENT_STATUSES }) => (
    <StatusBadge label={RESIDENT_STATUSES[status]} {...RESIDENT_STYLES[status]} />
);

export const VehicleActiveBadge = ({ active }: { active: boolean }) =>
    active ? <StatusBadge label="Đang gửi" color="success" icon={CheckCircle} /> : <StatusBadge label="Đã ngừng gửi" color="gray" icon={PauseCircle} />;
