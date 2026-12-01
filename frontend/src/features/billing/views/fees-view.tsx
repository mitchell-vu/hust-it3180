import { DotsVertical, Pencil01, Plus, ReceiptCheck, SearchLg, Trash01 } from "@untitledui/icons";
import { ListTableCard } from "@/components/ui/list-table-card";
import { AppModal } from "@/components/ui/modals/app-modal";
import { ConfirmDialog } from "@/components/ui/modals/confirm-dialog";
import { PageContainer, PageHeader } from "@/components/ui/page-header";
import { StatusView } from "@/components/ui/status-view";
import { TableEmptyState } from "@/components/ui/table-empty-state";
import { TableCard } from "@/components/untitledui/application/table/table";
import { Button } from "@/components/untitledui/base/buttons/button";
import { ButtonUtility } from "@/components/untitledui/base/buttons/button-utility";
import { Dropdown } from "@/components/untitledui/base/dropdown/dropdown";
import { Input } from "@/components/untitledui/base/input/input";
import { FEE_TYPES, type Fee, type FeeType, formatMoney, formatPeriod } from "../models/billing.model";
import { useFeesViewModel } from "../viewmodels/use-fees-view-model";
import { BillingSelect } from "./billing-select";
import { BillingTable } from "./billing-table";

const types = Object.entries(FEE_TYPES).map(([id, label]) => ({ id, label }));
const columns = ["Tên khoản thu", "Loại khoản thu", "Kỳ thu", "Đơn giá / mức gợi ý", "Số hộ", ""];

const FeeActions = ({ fee, edit, remove }: { fee: Fee; edit: () => void; remove: () => void }) => (
    <Dropdown.Root>
        <ButtonUtility size="xs" color="tertiary" icon={DotsVertical} tooltip="Thao tác" aria-label={`Thao tác với ${fee.name}`} />
        <Dropdown.Popover className="w-min">
            <Dropdown.Menu disabledKeys={fee.payments.length ? ["remove"] : []} onAction={(key) => (key === "edit" ? edit() : remove())}>
                <Dropdown.Item id="edit" icon={Pencil01}>
                    <span className="whitespace-nowrap">Sửa khoản thu</span>
                </Dropdown.Item>
                <Dropdown.Separator />
                <Dropdown.Item id="remove" icon={Trash01}>
                    <span className="whitespace-nowrap">Xóa khoản thu</span>
                </Dropdown.Item>
            </Dropdown.Menu>
        </Dropdown.Popover>
    </Dropdown.Root>
);

export const FeesView = () => {
    const vm = useFeesViewModel();
    const { draft, modal, busy, errors } = vm;
    const locked = busy || !!modal?.fee?.payments.length;

    return (
        <PageContainer>
            <PageHeader
                title="Khoản thu"
                actions={
                    <Button iconLeading={Plus} onPress={() => vm.open("edit")} isDisabled={vm.loading || !!vm.error}>
                        Tạo khoản thu
                    </Button>
                }
            />
            {vm.error ? (
                <StatusView icon={ReceiptCheck} title="Không tải được khoản thu" description={vm.error} actions={<Button onPress={vm.retry}>Thử lại</Button>} />
            ) : (
                <ListTableCard aria-busy={vm.loading}>
                    <TableCard.Header
                        title="Danh sách khoản thu"
                        className="md:items-center"
                        badge={vm.loading ? undefined : String(vm.matches.length)}
                        contentTrailing={
                            <Input
                                aria-label="Tìm khoản thu"
                                placeholder="Tìm khoản thu"
                                icon={SearchLg}
                                size="sm"
                                className="w-full md:w-64 md:shrink-0"
                                value={vm.search}
                                onChange={vm.setSearch}
                            />
                        }
                    />
                    <BillingTable
                        title="Danh sách khoản thu"
                        columns={columns}
                        loading={vm.loading}
                        empty={
                            vm.search.trim() ? (
                                <TableEmptyState
                                    icon={SearchLg}
                                    title="Không tìm thấy khoản thu"
                                    actions={
                                        <Button color="secondary" onPress={() => vm.setSearch("")}>
                                            Xóa tìm kiếm
                                        </Button>
                                    }
                                />
                            ) : (
                                <TableEmptyState
                                    icon={ReceiptCheck}
                                    title="Chưa có khoản thu"
                                    description="Tạo đợt thu để ghi nhận thanh toán theo hộ."
                                    actions={
                                        <Button iconLeading={Plus} onPress={() => vm.open("edit")}>
                                            Tạo khoản thu
                                        </Button>
                                    }
                                />
                            )
                        }
                        rows={vm.matches.map((fee) => ({
                            id: fee.id,
                            onAction: () => vm.open("edit", fee),
                            cells: [
                                fee.name,
                                FEE_TYPES[fee.type],
                                formatPeriod(fee.period),
                                formatMoney(fee.rate) + (fee.type === "contribution" ? "" : "/m²"),
                                fee.charges.length,
                                <FeeActions fee={fee} edit={() => vm.open("edit", fee)} remove={() => vm.open("remove", fee)} />,
                            ],
                        }))}
                    />
                </ListTableCard>
            )}
            {modal?.type === "edit" && (
                <AppModal
                    isOpen={vm.isOpen}
                    onClose={vm.close}
                    isBusy={busy}
                    icon={ReceiptCheck}
                    size="md"
                    title={modal.fee ? "Sửa khoản thu" : "Tạo khoản thu"}
                    onSubmit={vm.saveDraft}
                    description={modal.fee?.payments.length ? "Đợt đã phát sinh thanh toán. Bạn có thể cập nhật tên khoản thu." : undefined}
                    footer={
                        <>
                            <Button color="secondary" onPress={vm.close} isDisabled={busy}>
                                Hủy
                            </Button>
                            <Button type="submit" isLoading={busy}>
                                Lưu
                            </Button>
                        </>
                    }
                >
                    <Input
                        label="Tên khoản thu"
                        isRequired
                        isDisabled={busy}
                        isInvalid={!!errors.name}
                        hint={errors.name}
                        value={draft.name}
                        onChange={(name) => vm.change({ name })}
                    />
                    <BillingSelect
                        label="Loại khoản thu"
                        items={types}
                        value={draft.type}
                        disabled={locked}
                        error={errors.type}
                        onChange={(type) => vm.change({ type: type as FeeType })}
                    />
                    <Input
                        label="Kỳ thu"
                        placeholder="mm/yyyy"
                        isRequired
                        isDisabled={locked}
                        isInvalid={!!errors.period}
                        hint={errors.period}
                        value={formatPeriod(draft.period)}
                        onChange={(value) => vm.change({ period: value.split("/").reverse().join("-") })}
                    />
                    <Input
                        label={draft.type === "contribution" ? "Mức gợi ý (đ/hộ)" : "Đơn giá (đ/m²)"}
                        inputMode="numeric"
                        isRequired
                        isDisabled={locked}
                        isInvalid={!!errors.rate}
                        hint={errors.rate}
                        value={draft.rate}
                        onChange={(rate) => vm.change({ rate })}
                    />
                </AppModal>
            )}
            {modal?.type === "remove" && (
                <ConfirmDialog
                    isOpen={vm.isOpen}
                    onClose={vm.close}
                    onConfirm={vm.confirmRemove}
                    isLoading={busy}
                    icon={Trash01}
                    tone="destructive"
                    title="Xóa khoản thu"
                    description={`Xóa đợt thu ${modal.fee?.name}?`}
                    confirmLabel="Xóa"
                />
            )}
        </PageContainer>
    );
};
