import { type ReactNode, useRef } from "react";
import { Car01, DotsVertical, Edit05, Pencil01, Plus, ReceiptCheck, RefreshCw01, SearchLg, Trash01, Upload01 } from "@untitledui/icons";
import { EmptyValue } from "@/components/ui/empty-value";
import { DateField } from "@/components/ui/form/date-field";
import { AppModal } from "@/components/ui/modals/app-modal";
import { ConfirmDialog } from "@/components/ui/modals/confirm-dialog";
import { PageContainer, PageHeader } from "@/components/ui/page-header";
import { StatusView } from "@/components/ui/status-view";
import { PaginatedTableCardRoot } from "@/components/ui/table/paginated-table-card-root";
import { TableEmptyState } from "@/components/ui/table/table-empty-state";
import { TableCard } from "@/components/untitledui/application/table/table";
import { Button } from "@/components/untitledui/base/buttons/button";
import { ButtonUtility } from "@/components/untitledui/base/buttons/button-utility";
import { Dropdown } from "@/components/untitledui/base/dropdown/dropdown";
import { Input } from "@/components/untitledui/base/input/input";
import { TextArea } from "@/components/untitledui/base/textarea/textarea";
import { VEHICLE_ICONS, VEHICLE_TYPES } from "@/features/resident-management";
import { FEE_TYPES, type FeeSummary, type FeeType, formatDate, formatMoney, formatPeriod, isUtility } from "../models/billing.model";
import { useFeesViewModel } from "../viewmodels/use-fees-view-model";
import { useParkingRatesViewModel } from "../viewmodels/use-parking-rates-view-model";
import { BillingPeriodField } from "./billing-fields";
import { BillingSelect } from "./billing-select";
import { BillingTable } from "./billing-table";

const types = Object.entries(FEE_TYPES).map(([id, label]) => ({ id, label }));
const columns = ["Tên khoản thu", "Loại khoản thu", "Kỳ thu", "Hạn nộp", "Đơn giá / mức gợi ý", "Số căn", ""];

interface FeeActionsProps {
    fee: FeeSummary;
    edit: () => void;
    sync: () => void;
    amounts: () => void;
    remove: () => void;
}

const FeeActions = ({ fee, edit, sync, amounts, remove }: FeeActionsProps) => (
    <Dropdown.Root>
        <ButtonUtility size="xs" color="tertiary" icon={DotsVertical} tooltip="Thao tác" aria-label={`Thao tác với ${fee.name}`} />
        <Dropdown.Popover className="w-min">
            <Dropdown.Menu
                disabledKeys={fee.paymentCount ? ["remove"] : []}
                onAction={(key) => (key === "edit" ? edit() : key === "sync" ? sync() : key === "amounts" ? amounts() : remove())}
            >
                <Dropdown.Item id="edit" icon={Pencil01}>
                    <span className="whitespace-nowrap">Sửa khoản thu</span>
                </Dropdown.Item>
                {isUtility(fee.type) ? (
                    <Dropdown.Item id="amounts" icon={Edit05}>
                        <span className="whitespace-nowrap">Nhập số tiền từng căn</span>
                    </Dropdown.Item>
                ) : (
                    <Dropdown.Item id="sync" icon={RefreshCw01}>
                        <span className="whitespace-nowrap">Bổ sung căn hộ mới</span>
                    </Dropdown.Item>
                )}
                <Dropdown.Separator />
                <Dropdown.Item id="remove" icon={Trash01}>
                    <span className="whitespace-nowrap">Xóa khoản thu</span>
                </Dropdown.Item>
            </Dropdown.Menu>
        </Dropdown.Popover>
    </Dropdown.Root>
);

const formatRate = (fee: FeeSummary): ReactNode => {
    if (fee.type === "parking") {
        const rates = fee.parkingRates;
        if (!rates) return <EmptyValue />;
        return (
            <span className="flex flex-col gap-0.5">
                {(["motorbike", "car"] as const).map((type) => {
                    const Icon = VEHICLE_ICONS[type];
                    return (
                        <span key={type} className="inline-flex items-center gap-1.5">
                            <Icon className="size-4 text-fg-quaternary" aria-label={VEHICLE_TYPES[type]} />
                            {formatMoney(rates[type])}
                        </span>
                    );
                })}
            </span>
        );
    }
    if (isUtility(fee.type)) return "Theo thông báo nhà cung cấp";
    return formatMoney(fee.rate) + (fee.type === "contribution" ? "" : "/m²");
};

export const FeesView = () => {
    const vm = useFeesViewModel();
    const { draft, modal, busy, errors } = vm;
    // Đơn giá hiện hành chỉ cần khi đang lập / sửa đợt phí gửi xe chưa có đơn giá riêng.
    const parking = useParkingRatesViewModel(vm.isOpen && vm.modal?.type === "edit" && vm.draft.type === "parking" && !vm.modal.fee?.parkingRates);
    const locked = busy || !!modal?.fee?.paymentCount;

    return (
        <PageContainer>
            <PageHeader
                title="Khoản thu"
                actions={
                    <>
                        <Button color="secondary" iconLeading={Car01} onPress={parking.open}>
                            Đơn giá gửi xe
                        </Button>
                        <Button iconLeading={Plus} onPress={() => vm.open("edit")} isDisabled={vm.loading || !!vm.error}>
                            Tạo khoản thu
                        </Button>
                    </>
                }
            />
            {vm.error ? (
                <StatusView icon={ReceiptCheck} title="Không tải được khoản thu" description={vm.error} actions={<Button onPress={vm.retry}>Thử lại</Button>} />
            ) : (
                <PaginatedTableCardRoot aria-busy={vm.loading || vm.fetching} pagination={vm.pagination}>
                    <TableCard.Header
                        title="Danh sách khoản thu"
                        className="md:items-center"
                        badge={vm.loading ? undefined : String(vm.total)}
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
                        rows={vm.fees.map((fee) => ({
                            id: fee.id,
                            onAction: () => vm.open("edit", fee),
                            cells: [
                                fee.name,
                                FEE_TYPES[fee.type],
                                formatPeriod(fee.period),
                                formatDate(fee.dueDate),
                                formatRate(fee),
                                fee.chargeCount,
                                <FeeActions
                                    fee={fee}
                                    edit={() => vm.open("edit", fee)}
                                    sync={() => vm.syncCharges(fee.id)}
                                    amounts={() => vm.openAmounts(fee)}
                                    remove={() => vm.open("remove", fee)}
                                />,
                            ],
                        }))}
                    />
                </PaginatedTableCardRoot>
            )}
            {modal?.type === "edit" && (
                <AppModal
                    isOpen={vm.isOpen}
                    onClose={vm.close}
                    isBusy={busy}
                    icon={ReceiptCheck}
                    size="md"
                    scrollBody
                    title={modal.fee ? "Sửa khoản thu" : "Tạo khoản thu"}
                    onSubmit={vm.saveDraft}
                    description={
                        modal.fee?.paymentCount
                            ? "Đợt đã phát sinh thanh toán. Bạn có thể cập nhật tên, hạn nộp và mô tả."
                            : draft.type === "parking"
                              ? "Số phải thu lập theo phương tiện từng căn đăng ký gửi trong kỳ."
                              : isUtility(draft.type)
                                ? "Lập đợt trước, sau đó nhập số tiền từng căn (tay hoặc từ file CSV) theo thông báo của nhà cung cấp."
                                : draft.type === "contribution"
                                  ? "Đóng góp tự nguyện: mọi căn hộ, không bắt buộc, nộp theo số tiền thực tế."
                                  : "Số phải thu được lập cho mọi căn hộ theo diện tích."
                    }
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
                    <BillingPeriodField value={draft.period} disabled={locked} error={errors.period} onChange={(period) => vm.change({ period })} />
                    {draft.type === "parking" ? (
                        <p className="text-sm text-tertiary">
                            Tính theo phương tiện đăng ký gửi trong kỳ (tròn tháng):{" "}
                            {formatMoney(modal.fee?.parkingRates?.motorbike ?? parking.rates.motorbike)}
                            /xe máy, {formatMoney(modal.fee?.parkingRates?.car ?? parking.rates.car)}/ô tô. Chỉ căn có xe mới có khoản phải thu.
                        </p>
                    ) : isUtility(draft.type) ? null : (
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
                    )}
                    <DateField
                        required
                        label={draft.type === "contribution" ? "Kết thúc đợt" : "Hạn nộp"}
                        value={draft.dueDate}
                        disabled={busy}
                        error={errors.dueDate}
                        onChange={(dueDate) => vm.change({ dueDate })}
                    />
                    <TextArea
                        label="Mô tả"
                        rows={3}
                        isDisabled={busy}
                        isInvalid={!!errors.description}
                        hint={errors.description}
                        value={draft.description}
                        onChange={(description) => vm.change({ description })}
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
            {modal?.type === "amounts" && modal.fee && <UtilityAmountsModal vm={vm} fee={modal.fee} />}
            <AppModal
                isOpen={parking.isOpen}
                onClose={parking.close}
                isBusy={parking.busy}
                icon={Car01}
                size="sm"
                title="Đơn giá gửi xe"
                description="Áp dụng cho các đợt phí gửi xe lập sau khi lưu. Đợt đã lập giữ nguyên đơn giá cũ."
                onSubmit={parking.save}
                footer={
                    <>
                        <Button color="secondary" onPress={parking.close} isDisabled={parking.busy}>
                            Hủy
                        </Button>
                        <Button type="submit" isLoading={parking.busy} isDisabled={parking.loading}>
                            Lưu
                        </Button>
                    </>
                }
            >
                <Input
                    label="Xe máy (đ/xe/tháng)"
                    inputMode="numeric"
                    isRequired
                    isDisabled={parking.busy || parking.loading}
                    isInvalid={!!parking.errors.motorbike || !!parking.loadError}
                    hint={parking.errors.motorbike ?? parking.loadError}
                    value={parking.draft.motorbike}
                    onChange={(motorbike) => parking.change({ motorbike })}
                />
                <Input
                    label="Ô tô (đ/xe/tháng)"
                    inputMode="numeric"
                    isRequired
                    isDisabled={parking.busy || parking.loading}
                    isInvalid={!!parking.errors.car}
                    hint={parking.errors.car}
                    value={parking.draft.car}
                    onChange={(car) => parking.change({ car })}
                />
            </AppModal>
        </PageContainer>
    );
};

/** UC-V08 / UC-V09: nhập số tiền thu hộ từng căn, tay hoặc từ file CSV của nhà cung cấp. */
const UtilityAmountsModal = ({ vm, fee }: { vm: ReturnType<typeof useFeesViewModel>; fee: FeeSummary }) => {
    const fileRef = useRef<HTMLInputElement>(null);
    const total = Object.values(vm.amounts).reduce((sum, value) => sum + (Number(value.replace(/[\s.,]/g, "")) || 0), 0);

    return (
        <AppModal
            isOpen={vm.isOpen}
            onClose={vm.close}
            isBusy={vm.busy}
            icon={Edit05}
            size="md"
            scrollBody
            title="Nhập số tiền thu hộ"
            description={`${fee.name} - kỳ ${formatPeriod(fee.period)}. Để trống căn không phát sinh. Căn đã nộp tiền không sửa được.`}
            onSubmit={vm.amountsReady ? vm.saveAmounts : undefined}
            footer={
                <>
                    <Button color="secondary" onPress={vm.close} isDisabled={vm.busy}>
                        Hủy
                    </Button>
                    <Button type="submit" isLoading={vm.busy} isDisabled={!vm.amountsReady}>
                        Lưu ({formatMoney(total)})
                    </Button>
                </>
            }
        >
            <div className="flex flex-col gap-2 rounded-lg bg-secondary p-3 text-sm text-secondary">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                        Nhập từ file CSV: mỗi dòng <code className="font-semibold">mã căn, số tiền</code>.{" "}
                        <a href="/samples/thu-ho-mau.csv" download className="font-semibold text-brand-secondary hover:underline">
                            Tải file mẫu
                        </a>
                    </span>
                    <Button
                        size="sm"
                        color="secondary"
                        iconLeading={Upload01}
                        onPress={() => fileRef.current?.click()}
                        isDisabled={!vm.amountsReady || vm.busy}
                    >
                        Chọn file CSV
                    </Button>
                    <input
                        ref={fileRef}
                        type="file"
                        accept=".csv,text/csv,text/plain"
                        className="hidden"
                        onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) void vm.importCsv(file);
                            event.target.value = "";
                        }}
                    />
                </div>
                {vm.importResult && (
                    <div className="flex flex-col gap-1">
                        <span className="font-medium text-primary">
                            Đã điền {vm.importResult.imported} căn từ file
                            {vm.importResult.errors.length ? `, bỏ qua ${vm.importResult.errors.length} dòng lỗi:` : "."}
                        </span>
                        {vm.importResult.errors.length > 0 && (
                            <ul className="max-h-28 list-disc overflow-y-auto pl-5 text-error-primary">
                                {vm.importResult.errors.map((message) => (
                                    <li key={message}>{message}</li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}
            </div>
            {vm.amountsError ? (
                <p className="text-sm text-error-primary">Không tải được danh sách căn hộ: {vm.amountsError}</p>
            ) : vm.amountsReady && vm.apartments ? (
                <div className="flex flex-col gap-3">
                    {vm.apartments.map((apartment) => (
                        <Input
                            key={apartment.id}
                            label={`Căn ${apartment.code}${apartment.owner ? " - " + apartment.owner : ""}`}
                            inputMode="numeric"
                            placeholder="Không phát sinh"
                            isDisabled={vm.busy || vm.paidApartments.has(apartment.id)}
                            isInvalid={!!vm.errors[apartment.id]}
                            hint={vm.errors[apartment.id] ?? (vm.paidApartments.has(apartment.id) ? "Đã nộp tiền, không sửa được." : undefined)}
                            value={vm.amounts[apartment.id] ?? ""}
                            onChange={(value) => vm.changeAmount(apartment.id, value)}
                        />
                    ))}
                </div>
            ) : (
                <p className="text-sm text-tertiary">Đang tải danh sách căn hộ…</p>
            )}
        </AppModal>
    );
};
