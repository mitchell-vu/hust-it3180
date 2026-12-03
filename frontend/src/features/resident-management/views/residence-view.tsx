import type { ReactNode } from "react";
import { Building07, Car01, DotsVertical, HomeLine, Passport, Pencil01, Plus, SearchLg, Trash01, Upload01, UserCircle } from "@untitledui/icons";
import { ConfirmDialog } from "@/components/ui/modals/confirm-dialog";
import { orEmpty } from "@/components/ui/or-empty";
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
import { formatNumber } from "@/utils/format";
import {
    type ResidenceDefinition,
    apartmentDefinition,
    displayField,
    householdDefinition,
    residentDefinition,
    stayDefinition,
    vehicleDefinition,
} from "../models/residence-fields";
import type { ImportKind } from "../models/residence-import.model";
import type { ResidenceKind, ResidenceRecord } from "../models/residence.model";
import { residenceRepository } from "../resident-management.container";
import { useImportViewModel } from "../viewmodels/use-import-view-model";
import { useResidenceViewModel } from "../viewmodels/use-residence-view-model";
import { HouseholdMembers } from "./household-members";
import { ImportModal } from "./import-modal";
import { ApartmentStatusBadge, ResidentStatusBadge, VehicleActiveBadge } from "./residence-badges";
import { ResidenceContext } from "./residence-context";
import { ResidenceEditorModal } from "./residence-editor-modal";
import { VehicleTypeBadge } from "./vehicle-type-badge";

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

/** Ô bảng hiển thị dạng badge (trạng thái, loại…). `undefined` = hiển thị chữ như bình thường. */
const residenceCellBadge = <K extends ResidenceKind>(kind: K, key: string, record: ResidenceRecord<K>): ReactNode | undefined => {
    if (kind === "apartments" && key === "status") return <ApartmentStatusBadge status={(record as ResidenceRecord<"apartments">).status} />;
    if (kind === "residents" && key === "status") return <ResidentStatusBadge status={(record as ResidenceRecord<"residents">).status} />;
    if (kind === "vehicles" && key === "type") return <VehicleTypeBadge type={(record as ResidenceRecord<"vehicles">).type} />;
    if (kind === "vehicles" && key === "status") return <VehicleActiveBadge active={(record as ResidenceRecord<"vehicles">).active} />;
    return undefined;
};

const icons = { apartments: Building07, households: HomeLine, residents: UserCircle, stays: Passport, vehicles: Car01 };

const ResidenceView = <K extends ResidenceKind>({ kind, definition }: { kind: K; definition: ResidenceDefinition<K> }) => {
    const vm = useResidenceViewModel(kind, definition, residenceRepository);
    // Nhập từ tệp chỉ có ở căn hộ (UC-22) và hộ khẩu kèm nhân khẩu (UC-23).
    const importKind: ImportKind | undefined = kind === "apartments" ? "apartments" : kind === "households" ? "households" : undefined;
    const importer = useImportViewModel(importKind ?? "apartments", residenceRepository);
    const Icon = icons[kind];
    const { title, singular } = definition;
    const { dialog, isDialogOpen } = vm;
    const columns = definition.fields.filter(({ key }) => definition.columns.includes(key));

    return (
        <PageContainer>
            <PageHeader
                title={title}
                actions={
                    <>
                        {importKind && (
                            <Button color="secondary" iconLeading={Upload01} onPress={importer.open}>
                                Nhập từ tệp
                            </Button>
                        )}
                        <Button iconLeading={Plus} onPress={() => vm.openEdit()} isDisabled={vm.load.loading || !!vm.load.error}>
                            Thêm {singular}
                        </Button>
                    </>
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
                <PaginatedTableCardRoot aria-busy={vm.load.loading || vm.isFetching} pagination={vm.pagination}>
                    <TableCard.Header
                        title={`Danh sách ${singular}`}
                        className="md:items-center"
                        badge={vm.load.loading ? undefined : formatNumber(vm.total)}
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
                                            actions={
                                                <Button iconLeading={Plus} onPress={() => vm.openEdit()}>
                                                    Thêm {singular}
                                                </Button>
                                            }
                                        />
                                    )
                                }
                            >
                                {(record) => (
                                    <Table.Row id={record.id} onAction={() => vm.openEdit(record)} className="cursor-pointer">
                                        {columns.map((field) => (
                                            <Table.Cell key={field.key} className={NOWRAP_KEYS.has(field.key) ? "whitespace-nowrap" : undefined}>
                                                {residenceCellBadge(kind, field.key, record) ?? orEmpty(displayField(field, record))}
                                            </Table.Cell>
                                        ))}
                                        {definition.extraColumns?.map((column) => (
                                            <Table.Cell key={column.id} className="whitespace-nowrap">
                                                {residenceCellBadge(kind, column.id, record) ?? orEmpty(column.display(record))}
                                            </Table.Cell>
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
                    key={dialog.session}
                    isOpen={isDialogOpen}
                    onClose={vm.close}
                    icon={Icon}
                    definition={definition}
                    recordId={dialog.record?.id}
                    draft={dialog.draft}
                    labels={dialog.labels}
                    errors={vm.errors}
                    busy={vm.busy && !vm.isMemberOpen}
                    onChange={vm.changeField}
                    onSave={vm.save}
                >
                    {kind === "households" && dialog.record && <HouseholdMembers householdId={dialog.record.id} busy={vm.busy} onAdd={vm.startMember} />}
                    {dialog.record && <ResidenceContext kind={kind} recordId={dialog.record.id} />}
                </ResidenceEditorModal>
            )}
            {vm.memberDraft && (
                <ResidenceEditorModal
                    isOpen={vm.isMemberOpen}
                    onClose={vm.cancelMember}
                    icon={UserCircle}
                    definition={residentDefinition}
                    draft={vm.memberDraft}
                    labels={vm.memberLabels}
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
            {importKind && <ImportModal kind={importKind} vm={importer} />}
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
