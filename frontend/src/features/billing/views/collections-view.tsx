import { AlertCircle, Clock, CoinsHand, ReceiptCheck, SearchLg, Users01 } from "@untitledui/icons";
import { EmptyValue } from "@/components/ui/empty-value";
import { InlineMeta } from "@/components/ui/inline-meta";
import { MetricGrid } from "@/components/ui/metric-grid";
import { AppModal } from "@/components/ui/modals/app-modal";
import { orEmpty } from "@/components/ui/or-empty";
import { PageContainer, PageHeader } from "@/components/ui/page-header";
import { StatusView } from "@/components/ui/status-view";
import { PaginatedTableCardRoot } from "@/components/ui/table/paginated-table-card-root";
import { TableEmptyState } from "@/components/ui/table/table-empty-state";
import { TableCard } from "@/components/untitledui/application/table/table";
import { BadgeWithDot } from "@/components/untitledui/base/badges/badges";
import { Button } from "@/components/untitledui/base/buttons/button";
import { Input } from "@/components/untitledui/base/input/input";
import { ComboBox } from "@/components/untitledui/base/select/combobox";
import { Select } from "@/components/untitledui/base/select/select";
import { type Fee, formatDate, formatMoney, formatReceiptNo, getRowStatus, isUtility } from "../models/billing.model";
import { useFeeLedgerViewModel } from "../viewmodels/use-fee-ledger-view-model";
import { BillingSelect } from "./billing-select";
import { BillingTable } from "./billing-table";
import { ReceiptModal } from "./receipt-modal";

const statuses = [
    { id: "all", label: "Tất cả trạng thái" },
    { id: "completed", label: "Đã nộp đủ / đã đóng góp" },
    { id: "pending", label: "Còn thiếu / chưa đóng góp" },
    { id: "overdue", label: "Quá hạn" },
];
const columns = ["Căn hộ", "Hộ khẩu", "Phải thu", "Đã thu", "Còn lại", "Trạng thái", ""];
const parkingColumns = ["Căn hộ", "Hộ khẩu", "Xe máy", "Ô tô", "Phải thu", "Đã thu", "Còn lại", "Trạng thái", ""];
const paymentDate = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

const FeeTotals = ({ fee }: { fee: Fee }) => {
    const total = fee; // backend đã tính sẵn phải thu / đã thu / còn lại / số căn
    const metrics =
        fee.type === "contribution"
            ? [
                  { label: "Đã đóng góp", value: formatMoney(total.paid), icon: CoinsHand },
                  { label: "Căn đã đóng góp", value: `${total.completed}/${total.count}`, icon: Users01 },
              ]
            : [
                  { label: "Phải thu", value: formatMoney(total.due), icon: ReceiptCheck },
                  { label: "Đã thu", value: formatMoney(total.paid), icon: CoinsHand },
                  { label: "Còn phải thu", value: formatMoney(total.remaining), icon: Clock },
                  { label: "Căn nộp đủ", value: `${total.completed}/${total.count}`, icon: Users01 },
                  { label: "Căn quá hạn", value: total.overdue, icon: AlertCircle },
              ];
    return <MetricGrid metrics={metrics} />;
};

export const CollectionsView = () => {
    const vm = useFeeLedgerViewModel();
    const { fee, row, voiding } = vm;
    const isContribution = fee?.type === "contribution";
    const canCollect = !!row && (isContribution || row.remaining > 0);
    const submitting = voiding || canCollect;

    return (
        <PageContainer>
            <PageHeader title="Thu phí" description="Ghi nhận tiền các căn hộ nộp theo từng đợt thu." />
            {vm.error ? (
                <StatusView
                    icon={CoinsHand}
                    title="Không tải được dữ liệu thu phí"
                    description={vm.error}
                    actions={<Button onPress={vm.retry}>Thử lại</Button>}
                />
            ) : (
                <>
                    <div className="grid gap-3 md:grid-cols-3">
                        <ComboBox
                            label="Khoản thu"
                            shortcut={false}
                            placeholder={vm.feeOptionsLoading ? "Đang tải…" : "Gõ để tìm khoản thu…"}
                            isDisabled={!vm.hasFees}
                            items={vm.feeOptions}
                            selectedKey={vm.feeId || null}
                            inputValue={vm.feeInput}
                            onInputChange={vm.setFeeInput}
                            onSelectionChange={(key) => key != null && vm.selectFee(String(key))}
                        >
                            {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
                        </ComboBox>
                        <Input label="Tìm căn hộ, hộ khẩu, chủ sở hữu" icon={SearchLg} value={vm.search} onChange={vm.setSearch} />
                        <BillingSelect label="Trạng thái" items={statuses} value={vm.status} onChange={vm.setStatus} />
                    </div>
                    {fee && (
                        <p className="-mt-4 text-sm text-tertiary">
                            <InlineMeta items={[`${isContribution ? "Kết thúc đợt" : "Hạn nộp"}: ${formatDate(fee.dueDate)}`, fee.description]} />
                        </p>
                    )}
                    {fee && <FeeTotals fee={fee} />}
                    <PaginatedTableCardRoot aria-busy={vm.loading} pagination={vm.pagination}>
                        <TableCard.Header title="Danh sách căn hộ theo đợt thu" badge={vm.loading ? undefined : String(vm.rows.length)} />
                        <BillingTable
                            title="Danh sách căn hộ theo đợt thu"
                            columns={fee?.type === "parking" ? parkingColumns : columns}
                            loading={vm.loading}
                            empty={
                                fee && !fee.rows.length ? (
                                    <TableEmptyState
                                        icon={CoinsHand}
                                        title={isUtility(fee.type) ? "Chưa nhập số tiền thu hộ" : "Đợt thu chưa có căn hộ"}
                                        description={
                                            isUtility(fee.type) ? 'Vào Khoản thu → "Nhập số tiền từng căn" để nhập theo thông báo của nhà cung cấp.' : undefined
                                        }
                                    />
                                ) : fee ? (
                                    <TableEmptyState
                                        icon={SearchLg}
                                        title="Không tìm thấy căn hộ phù hợp"
                                        actions={
                                            <Button color="secondary" onPress={vm.clearFilters}>
                                                Xóa bộ lọc
                                            </Button>
                                        }
                                    />
                                ) : (
                                    <TableEmptyState icon={CoinsHand} title="Chưa có khoản thu" description="Tạo đợt thu trước khi ghi nhận thanh toán." />
                                )
                            }
                            rows={vm.pageRows.map((item) => {
                                const status = fee ? getRowStatus(fee, item) : { label: "", color: "gray" as const };
                                return {
                                    id: item.apartmentId,
                                    onAction: () => vm.openPayment(item),
                                    cells: [
                                        item.apartmentCode,
                                        orEmpty(item.householdCode),
                                        ...(fee?.type === "parking"
                                            ? [orEmpty(item.vehicles?.motorbike, { zeroIsEmpty: true }), orEmpty(item.vehicles?.car, { zeroIsEmpty: true })]
                                            : []),
                                        isContribution ? <EmptyValue /> : formatMoney(item.due),
                                        formatMoney(item.paid),
                                        isContribution ? <EmptyValue /> : formatMoney(item.remaining),
                                        <BadgeWithDot type="modern" size="sm" color={status.color}>
                                            {status.label}
                                        </BadgeWithDot>,
                                        <Button size="sm" color="secondary" onPress={() => vm.openPayment(item)}>
                                            {isContribution || item.remaining > 0 ? "Ghi nhận" : "Lịch sử"}
                                        </Button>,
                                    ],
                                };
                            })}
                        />
                    </PaginatedTableCardRoot>
                </>
            )}
            {fee && row && (
                <AppModal
                    isOpen={vm.isOpen}
                    onClose={vm.close}
                    isBusy={vm.busy}
                    icon={CoinsHand}
                    size="md"
                    scrollBody
                    title={voiding ? "Huỷ giao dịch" : canCollect ? "Ghi nhận thanh toán" : "Lịch sử thanh toán"}
                    description={<InlineMeta items={[fee.name, `Căn ${row.apartmentCode}`, row.householdCode && `Hộ khẩu ${row.householdCode}`]} />}
                    onSubmit={submitting ? vm.submit : undefined}
                    footer={
                        <>
                            <Button color="secondary" onPress={voiding ? vm.cancelVoid : vm.close} isDisabled={vm.busy}>
                                {voiding ? "Quay lại" : canCollect ? "Hủy" : "Đóng"}
                            </Button>
                            {submitting && (
                                <Button type="submit" color={voiding ? "primary-destructive" : "primary"} isLoading={vm.busy}>
                                    {voiding ? "Huỷ giao dịch" : "Ghi nhận"}
                                </Button>
                            )}
                        </>
                    }
                >
                    {voiding ? (
                        <>
                            <p className="text-sm text-secondary">
                                Giao dịch {formatMoney(voiding.amount)} của {voiding.payer} lúc {paymentDate.format(new Date(voiding.at))} sẽ không còn được
                                tính vào số đã thu. Giao dịch vẫn được giữ lại trong lịch sử.
                            </p>
                            <Input
                                label="Lý do huỷ"
                                isRequired
                                autoFocus
                                isDisabled={vm.busy}
                                isInvalid={!!vm.errors.reason}
                                hint={vm.errors.reason}
                                value={vm.reason}
                                onChange={vm.setReason}
                            />
                        </>
                    ) : (
                        <>
                            {canCollect && (
                                <>
                                    <Input
                                        label="Số tiền (đ)"
                                        inputMode="numeric"
                                        isRequired
                                        isDisabled={vm.busy}
                                        isInvalid={!!vm.errors.amount}
                                        hint={vm.errors.amount ?? (isContribution ? undefined : `Còn phải thu ${formatMoney(row.remaining)}`)}
                                        value={vm.draft.amount}
                                        onChange={(amount) => vm.change({ amount })}
                                    />
                                    <Input
                                        label="Người nộp"
                                        isRequired
                                        isDisabled={vm.busy}
                                        isInvalid={!!vm.errors.payer}
                                        hint={vm.errors.payer}
                                        value={vm.draft.payer}
                                        onChange={(payer) => vm.change({ payer })}
                                    />
                                    <Input
                                        label="Ghi chú"
                                        placeholder="Ví dụ: chuyển khoản, nộp tiền mặt…"
                                        isDisabled={vm.busy}
                                        isInvalid={!!vm.errors.note}
                                        hint={vm.errors.note}
                                        value={vm.draft.note}
                                        onChange={(note) => vm.change({ note })}
                                    />
                                </>
                            )}
                            <section className="border-t border-secondary pt-4 text-sm">
                                <h3 className="font-semibold text-primary">Các lần đã nộp</h3>
                                {vm.entries.length ? (
                                    <ul className="mt-2 space-y-3">
                                        {vm.entries.map((entry) => (
                                            <li key={entry.id} className="flex items-start justify-between gap-3">
                                                <div className="flex min-w-0 flex-col">
                                                    <InlineMeta
                                                        className={entry.voided ? "text-tertiary line-through" : "font-medium text-primary"}
                                                        items={[formatMoney(entry.amount), entry.payer]}
                                                    />
                                                    <InlineMeta
                                                        className="text-tertiary"
                                                        items={[
                                                            formatReceiptNo(entry.receiptNo),
                                                            <time dateTime={entry.at}>{paymentDate.format(new Date(entry.at))}</time>,
                                                            entry.note,
                                                        ]}
                                                    />
                                                    {entry.voided && <span className="text-error-primary">Đã huỷ: {entry.voided.reason}</span>}
                                                </div>
                                                <div className="flex shrink-0 gap-3">
                                                    <Button size="sm" color="link-gray" isDisabled={vm.busy} onPress={() => vm.openReceipt(entry)}>
                                                        Biên lai
                                                    </Button>
                                                    {!entry.voided && (
                                                        <Button size="sm" color="link-destructive" isDisabled={vm.busy} onPress={() => vm.startVoid(entry)}>
                                                            Huỷ
                                                        </Button>
                                                    )}
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="mt-2 text-tertiary">Chưa có thanh toán.</p>
                                )}
                            </section>
                        </>
                    )}
                </AppModal>
            )}
            <ReceiptModal target={vm.receipt} onClose={vm.closeReceipt} />
        </PageContainer>
    );
};
