import { Building07, Car01, DotsVertical, HomeLine, Passport, Pencil01, Plus, SearchLg, Trash01, Users01 } from "@untitledui/icons";
import { ConfirmDialog } from "@/components/ui/modals/confirm-dialog";
import { PageContainer, PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton/skeleton";
import { StatusView } from "@/components/ui/status-view";
import { PaginatedTableCardRoot } from "@/components/ui/table/paginated-table-card-root";
import { TableEmptyState } from "@/components/ui/table/table-empty-state";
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
    vehicleDefinition,
} from "../models/residence-fields";
import type { ResidenceKind } from "../models/residence.model";
import { residenceRepository } from "../resident-management.container";
import { useResidenceViewModel } from "../viewmodels/use-residence-view-model";
import { HouseholdMembers } from "./household-members";
import { ResidenceContext } from "./residence-context";
import { ResidenceEditorModal } from "./residence-editor-modal";

const SKELETON_ROWS = ["loading-1", "loading-2", "loading-3", "loading-4", "loading-5"];

/** Mã, ngày, số: không xuống dòng giữa chừng (ví dụ "HK-001"). Tên và địa chỉ vẫn được xuống dòng. */
const NOWRAP_KEYS = new Set([
    "plate",
    "code",
    "apartmentId",
    "householdId",
    "floor",
    "area",
    "birthDate",
    "gender",
    "identity",
    "phone",
    "status",
    "type",
    "start",
    "end",
]);

const icons = { apartments: Building07, households: HomeLine, residents: Users01, stays: Passport, vehicles: Car01 };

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
                <PaginatedTableCardRoot aria-busy={vm.load.loading} pagination={vm.pagination}>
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
                            {definition.extraColumns?.map((column) => (
                                <Table.Head key={column.id} id={column.id} label={column.label} />
                            ))}
                            <Table.Head id="actions" aria-label="Thao tác" />
                        </Table.Header>
                        {vm.load.loading ? (
                            <ResidenceTableSkeleton columns={[...columns.map(({ key }) => key), ...(definition.extraColumns?.map(({ id }) => id) ?? [])]} />
                        ) : (
                            <Table.Body
                                items={vm.pageRecords}
                                // Ô hiển thị đọc thêm từ vm.data (mã căn, tên chủ hộ, số thành viên…): vẽ lại dòng khi dữ liệu đổi.
                                dependencies={[vm.data]}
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
                                            <Table.Cell key={field.key} className={NOWRAP_KEYS.has(field.key) ? "whitespace-nowrap" : undefined}>
                                                {displayField(field, record, vm.data) || "—"}
                                            </Table.Cell>
                                        ))}
                                        {definition.extraColumns?.map((column) => (
                                            <Table.Cell key={column.id}>{column.display(record, vm.data)}</Table.Cell>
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
                </PaginatedTableCardRoot>
            )}
            {dialog?.type === "edit" && (
                <ResidenceEditorModal
                    isOpen={isDialogOpen}
                    onClose={vm.close}
                    icon={Icon}
                    definition={definition}
                    recordId={dialog.id}
                    draft={dialog.draft}
                    data={vm.data}
                    errors={vm.errors}
                    busy={vm.busy && !vm.isMemberOpen}
                    onChange={vm.changeField}
                    onSave={vm.save}
                >
                    {kind === "households" && dialog.id && <HouseholdMembers householdId={dialog.id} data={vm.data} busy={vm.busy} onAdd={vm.startMember} />}
                    {dialog.id && <ResidenceContext kind={kind} recordId={dialog.id} data={vm.data} />}
                </ResidenceEditorModal>
            )}
            {vm.memberDraft && (
                <ResidenceEditorModal
                    isOpen={vm.isMemberOpen}
                    onClose={vm.cancelMember}
                    icon={Users01}
                    definition={residentDefinition}
                    draft={vm.memberDraft}
                    data={vm.data}
                    errors={vm.memberErrors}
                    busy={vm.busy}
                    lockedField="householdId"
                    onChange={vm.changeMember}
                    onSave={vm.saveMember}
                />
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
export const VehiclesView = () => <ResidenceView kind="vehicles" definition={vehicleDefinition} />;
