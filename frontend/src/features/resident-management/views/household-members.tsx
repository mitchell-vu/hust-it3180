import { Plus } from "@untitledui/icons";
import { AvatarLabelGroup } from "@/components/untitledui/base/avatar/avatar-label-group";
import { Badge, BadgeWithDot } from "@/components/untitledui/base/badges/badges";
import { Button } from "@/components/untitledui/base/buttons/button";
import { getInitials } from "@/utils/format";
import { RESIDENT_STATUSES, type ResidenceSnapshot } from "../models/residence.model";

interface HouseholdMembersProps {
    householdId: string;
    data: ResidenceSnapshot;
    busy: boolean;
    onAdd: () => void;
}

export const HouseholdMembers = ({ householdId, data, busy, onAdd }: HouseholdMembersProps) => {
    const members = data.residents.filter((resident) => resident.householdId === householdId);
    const headId = data.households.find((household) => household.id === householdId)?.headId;

    return (
        <section className="flex flex-col gap-3 border-t border-secondary pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-primary">Thành viên trong hộ</h3>
                    <Badge size="sm" color="gray" type="modern">
                        {members.length}
                    </Badge>
                </div>
                <Button type="button" size="sm" color="secondary" iconLeading={Plus} isDisabled={busy} onPress={onAdd}>
                    Thêm thành viên
                </Button>
            </div>
            {members.length > 0 ? (
                <ul className="max-h-48 divide-y divide-secondary overflow-y-auto rounded-lg border border-secondary px-3">
                    {members.map((member) => (
                        <li key={member.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                            <AvatarLabelGroup
                                size="sm"
                                initials={getInitials(member.name)}
                                title={member.name}
                                subtitle={member.id === headId ? "Chủ hộ" : member.relationship || undefined}
                            />
                            <BadgeWithDot type="modern" size="sm" color={member.status === "active" ? "success" : "gray"}>
                                {RESIDENT_STATUSES[member.status]}
                            </BadgeWithDot>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-sm text-tertiary">Chưa có thành viên.</p>
            )}
        </section>
    );
};
