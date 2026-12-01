import { Plus } from "@untitledui/icons";
import { AvatarLabelGroup } from "@/components/untitledui/base/avatar/avatar-label-group";
import { Badge, BadgeWithDot } from "@/components/untitledui/base/badges/badges";
import { Button } from "@/components/untitledui/base/buttons/button";
import { getInitials } from "@/utils/format";
import { residentDefinition } from "../models/residence-fields";
import { RESIDENT_STATUSES, type ResidenceDraft, type ResidenceSnapshot } from "../models/residence.model";
import { ResidenceForm } from "./residence-form";

const memberDefinition = {
    ...residentDefinition,
    fields: residentDefinition.fields.filter(({ key }) => key !== "householdId" && key !== "status"),
};

interface HouseholdMembersProps {
    householdId: string;
    data: ResidenceSnapshot;
    draft?: ResidenceDraft<"residents">;
    errors: Partial<Record<string, string>>;
    busy: boolean;
    onAdd: () => void;
    onCancel: () => void;
    onChange: (field: keyof ResidenceDraft<"residents">, value: string) => void;
}

export const HouseholdMembers = ({ householdId, data, draft, errors, busy, onAdd, onCancel, onChange }: HouseholdMembersProps) => {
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
                {!draft && (
                    <Button type="button" size="sm" color="secondary" iconLeading={Plus} isDisabled={busy} onPress={onAdd}>
                        Thêm thành viên
                    </Button>
                )}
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
                !draft && <p className="text-sm text-tertiary">Chưa có thành viên.</p>
            )}
            {draft && (
                <fieldset className="grid gap-3 rounded-lg border border-secondary p-3">
                    <legend className="px-1 text-sm font-semibold text-primary">Thành viên mới</legend>
                    <ResidenceForm definition={memberDefinition} draft={draft} data={data} errors={errors} busy={busy} onChange={onChange} />
                    <div className="flex flex-wrap justify-end gap-2">
                        <Button type="button" size="sm" color="secondary" isDisabled={busy} onPress={onCancel}>
                            Hủy thêm
                        </Button>
                        <Button type="submit" size="sm" isLoading={busy} showTextWhileLoading>
                            Lưu thành viên
                        </Button>
                    </div>
                </fieldset>
            )}
        </section>
    );
};
