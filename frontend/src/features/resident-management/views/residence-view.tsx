import { Building07, DotsVertical, HomeLine, Passport, Pencil01, Plus, SearchLg, Trash01, Users01 } from "@untitledui/icons";
import { ListTableCard } from "@/components/ui/list-table-card";
import { AppModal } from "@/components/ui/modals/app-modal";
import { ConfirmDialog } from "@/components/ui/modals/confirm-dialog";
import { PageContainer, PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton/skeleton";
import { StatusView } from "@/components/ui/status-view";
import { TableEmptyState } from "@/components/ui/table-empty-state";
import { Table, TableCard } from "@/components/untitledui/application/table/table";
import { Button } from "@/components/untitledui/base/buttons/button";
import { ButtonUtility } from "@/components/untitledui/base/buttons/button-utility";
import { Dropdown } from "@/components/untitledui/base/dropdown/dropdown";
import { Input } from "@/components/untitledui/base/input/input";
import {
    type ResidenceDefinition,
    apartmentDefinition,
    displayField,
    householdDefinition,
    residentDefinition,
    stayDefinition,
} from "../models/residence-fields";
import type { ResidenceKind } from "../models/residence.model";
import { residenceRepository } from "../resident-management.container";
import { useResidenceViewModel } from "../viewmodels/use-residence-view-model";
import { HouseholdMembers } from "./household-members";
import { ResidenceContext } from "./residence-context";
import { ResidenceForm } from "./residence-form";

const SKELETON_ROWS = ["loading-1", "loading-2", "loading-3", "loading-4", "loading-5"];

const icons = { apartments: Building07, households: HomeLine, residents: Users01, stays: Passport };

const ResidenceView = <K extends ResidenceKind>({ kind, definition }: { kind: K; definition: ResidenceDefinition<K> }) => {
    const vm = useResidenceViewModel(kind, definition, residenceRepository);
    const Icon = icons[kind];
    const { title, singular } = definition;
    const { dialog, isDialogOpen } = vm;
    const columns = definition.fields.filter(({ key }) => definition.columns.includes(key));
    const prerequisite =
        kind === "households" && !vm.data.apartments.length
            ? "Thêm căn hộ trước khi tạo hộ khẩu."
            : kind === "residents" && !vm.data.households.length
              ? "Thêm hộ khẩu trước khi tạo nhân khẩu."
              : undefined;

    return (
        <PageContainer>
            <PageHeader
                title={title}
                actions={
                    <Button iconLeading={Plus} onPress={() => vm.openEdit()} isDisabled={vm.load.loading || !!vm.load.error || !!prerequisite}>
                        Thêm {singular}
                    </Button>
                }
            />
            {vm.load.error ? (
                <StatusView
                    icon={Icon}
                    title={`Không tải được ${singular}`}
                    description={vm.load.error}
                    actions={
                        <Button color="secondary" onPress={vm.retry}>
                            Thử lại
                        </Button>
                    }
                />
            ) : (
                <ListTableCard aria-busy={vm.load.loading}>
                    <TableCard.Header
                        title={`Danh sách ${singular}`}
                        className="md:items-center"
                        badge={vm.load.loading ? undefined : String(vm.records.length)}
                        contentTrailing={
                            <Input
                                aria-label={`Tìm ${singular}`}
                                placeholder={`Tìm ${singular}`}
                                icon={SearchLg}
                                size="sm"
                                className="w-full md:w-64 md:shrink-0"
                                value={vm.search}
                                onChange={vm.setSearch}
                            />
                        }
                    />
                    <Table aria-label={`Danh sách ${singular}`}>
                        <Table.Header>
                            {columns.map((field, index) => (
                                <Table.Head key={field.key} id={field.key} label={field.label} isRowHeader={index === 0} />
                            ))}
                            <Table.Head id="actions" aria-label="Thao tác" />
                        </Table.Header>
                        {vm.load.loading ? (
                            <ResidenceTableSkeleton columns={columns.map(({ key }) => key)} />
                        ) : (
                            <Table.Body
                                items={vm.records}
                                renderEmptyState={() =>
                                    vm.search.trim() ? (
                                        <TableEmptyState
                                            icon={SearchLg}
                                            title="Không tìm thấy kết quả"
                                            actions={
                                                <Button color="secondary" onPress={() => vm.setSearch("")}>
                                                    Xóa tìm kiếm
                                                </Button>
                                            }
                                        />
                                    ) : (
                                        <TableEmptyState
                                            icon={Icon}
                                            title={`Chưa có ${singular}`}
                                            description={prerequisite}
                                            actions={
                                                !prerequisite && (
                                                    <Button iconLeading={Plus} onPress={() => vm.openEdit()}>
                                                        Thêm {singular}
                                                    </Button>
                                                )
                                            }
                                        />
                                    )
                                }
                            >
                                {(record) => (
                                    <Table.Row id={record.id} onAction={() => vm.openEdit(record)} className="cursor-pointer">
                                        {columns.map((field) => (
                                            <Table.Cell key={field.key}>{displayField(field, record, vm.data) || "—"}</Table.Cell>
                                        ))}
                                        <Table.Cell className="px-4">
                                            <ResidenceRowActions
                                                name={definition.name(record)}
                                                singular={singular}
                                                onEdit={() => vm.openEdit(record)}
                                                onRemove={() => vm.openRemove(record)}
                                            />
                                        </Table.Cell>
                                    </Table.Row>
                                )}
                            </Table.Body>
                        )}
                    </Table>
                </ListTableCard>
            )}
            {dialog?.type === "edit" && (
                <AppModal
                    isOpen={isDialogOpen}
                    onClose={vm.close}
                    icon={Icon}
                    size="md"
                    title={`${dialog.id ? "Sửa" : "Thêm"} ${singular}`}
                    isBusy={vm.busy}
                    onSubmit={vm.save}
                    footer={
                        <>
                            <Button color="secondary" onPress={vm.close} isDisabled={vm.busy}>
                                Hủy
                            </Button>
                            <Button type="submit" isDisabled={!!vm.memberDraft} isLoading={vm.busy && !vm.memberDraft} showTextWhileLoading>
                                Lưu
                            </Button>
                        </>
                    }
                >
                    <ResidenceForm
                        definition={definition}
                        draft={dialog.draft}
                        recordId={dialog.id}
                        data={vm.data}
                        errors={vm.errors}
                        busy={vm.busy || !!vm.memberDraft}
                        onChange={vm.changeField}
                    />
                    {kind === "households" && dialog.id && (
                        <HouseholdMembers
                            householdId={dialog.id}
                            data={vm.data}
                            draft={vm.memberDraft}
                            errors={vm.memberErrors}
                            busy={vm.busy}
                            onAdd={vm.startMember}
                            onCancel={vm.cancelMember}
                            onChange={vm.changeMember}
                        />
                    )}
                    {dialog.id && <ResidenceContext kind={kind} recordId={dialog.id} data={vm.data} />}
                </AppModal>
            )}
            {dialog?.type === "remove" && (
                <ConfirmDialog
                    isOpen={isDialogOpen}
                    onClose={vm.close}
                    onConfirm={vm.remove}
                    icon={Trash01}
                    tone="destructive"
                    title={`Xóa ${singular}`}
                    description={`Bạn có muốn xóa hồ sơ ${definition.name(dialog.record)}?`}
                    confirmLabel="Xóa"
                    isLoading={vm.busy}
                />
            )}
        </PageContainer>
    );
};

const ResidenceTableSkeleton = ({ columns }: { columns: string[] }) => (
    <Table.Body>
        {SKELETON_ROWS.map((id) => (
            <Table.Row key={id} id={id}>
                {columns.map((column) => (
                    <Table.Cell key={column}>
                        <Skeleton className="h-3.5 w-20 max-w-full" />
                    </Table.Cell>
                ))}
                <Table.Cell className="px-4">
                    <Skeleton className="size-5" />
                </Table.Cell>
            </Table.Row>
        ))}
    </Table.Body>
);

interface ResidenceRowActionsProps {
    name: string;
    singular: string;
    onEdit: () => void;
    onRemove: () => void;
}

const ResidenceRowActions = ({ name, singular, onEdit, onRemove }: ResidenceRowActionsProps) => (
    <Dropdown.Root>
        <ButtonUtility size="xs" color="tertiary" icon={DotsVertical} tooltip="Thao tác" aria-label={`Thao tác với ${name}`} />
        <Dropdown.Popover className="w-min">
            <Dropdown.Menu
                onAction={(action) => {
                    if (action === "edit") onEdit();
                    if (action === "remove") onRemove();
                }}
            >
                <Dropdown.Item id="edit" icon={Pencil01}>
                    <span className="pr-4 whitespace-nowrap">Sửa {singular}</span>
                </Dropdown.Item>
                <Dropdown.Separator />
                <Dropdown.Item id="remove" icon={Trash01}>
                    <span className="pr-4 whitespace-nowrap">Xóa {singular}</span>
                </Dropdown.Item>
            </Dropdown.Menu>
        </Dropdown.Popover>
    </Dropdown.Root>
);

export const ApartmentsView = () => <ResidenceView kind="apartments" definition={apartmentDefinition} />;
export const HouseholdsView = () => <ResidenceView kind="households" definition={householdDefinition} />;
export const ResidentsView = () => <ResidenceView kind="residents" definition={residentDefinition} />;

export const ResidencyView = () => <ResidenceView kind="stays" definition={stayDefinition} />;
