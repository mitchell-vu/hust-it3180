import { Plus } from "@untitledui/icons";
import { AvatarLabelGroup } from "@/components/untitledui/base/avatar/avatar-label-group";
import { Badge, BadgeWithDot } from "@/components/untitledui/base/badges/badges";
import { Button } from "@/components/untitledui/base/buttons/button";
import { getInitials } from "@/utils/format";
import { RESIDENT_STATUSES } from "../models/residence.model";
import { residenceRepository } from "../resident-management.container";
import { useHouseholdMembers } from "../viewmodels/use-residence-lookups";

interface HouseholdMembersProps {
    householdId: string;
    busy: boolean;
    onAdd: () => void;
}

export const HouseholdMembers = ({ householdId, busy, onAdd }: HouseholdMembersProps) => {
    const { members, loading, error } = useHouseholdMembers(residenceRepository, householdId);

    return (
        <section className="flex flex-col gap-3 border-t border-secondary pt-4">
            <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-primary">Thành viên trong hộ</h3>
                <Badge size="sm" color="gray" type="modern">
                    {loading ? "…" : members.length}
                </Badge>
            </div>
            {loading ? (
                <p className="text-sm text-tertiary">Đang tải thành viên…</p>
            ) : error ? (
                <p className="text-sm text-error-primary">{error}</p>
            ) : members.length > 0 ? (
                <ul className="max-h-48 divide-y divide-secondary overflow-y-auto rounded-lg border border-secondary px-3">
                    {members.map((member) => (
                        <li key={member.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                            <AvatarLabelGroup
                                size="sm"
                                initials={getInitials(member.name)}
                                title={member.name}
                                subtitle={member.isHead ? "Chủ hộ" : member.relationship || undefined}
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
            <Button type="button" size="sm" color="secondary" iconLeading={Plus} isDisabled={busy} onPress={onAdd} className="self-start">
                Thêm thành viên
            </Button>
        </section>
    );
};
