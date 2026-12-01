import { BarChartSquare02, Clock, CoinsHand, ReceiptCheck, SearchLg, Users01 } from "@untitledui/icons";
import { ListTableCard } from "@/components/ui/list-table-card";
import { MetricGrid } from "@/components/ui/metric-grid";
import { AppModal } from "@/components/ui/modals/app-modal";
import { PageContainer, PageHeader } from "@/components/ui/page-header";
import { StatusView } from "@/components/ui/status-view";
import { TableEmptyState } from "@/components/ui/table-empty-state";
import { TableCard } from "@/components/untitledui/application/table/table";
import { BadgeWithDot } from "@/components/untitledui/base/badges/badges";
import { Button } from "@/components/untitledui/base/buttons/button";
import { Input } from "@/components/untitledui/base/input/input";
import { type Fee, formatMoney, formatPeriod, summarizeFee } from "../models/billing.model";
import { useFeeLedgerViewModel } from "../viewmodels/use-fee-ledger-view-model";
import { BillingSelect } from "./billing-select";
import { BillingTable } from "./billing-table";

const statuses = [
    { id: "all", label: "Tất cả trạng thái" },
    { id: "completed", label: "Đã nộp đủ / đã đóng góp" },
    { id: "pending", label: "Còn thiếu / chưa đóng góp" },
];
const columns = ["Hộ khẩu", "Căn hộ", "Phải thu", "Đã thu", "Còn lại", "Trạng thái"];
const paymentDate = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

const FeeTotals = ({ fee }: { fee: Fee }) => {
    const total = summarizeFee(fee);
    const metrics = [
        ...(fee.type === "contribution"
            ? []
            : [
                  { label: "Phải thu", value: formatMoney(total.due), icon: ReceiptCheck },
                  { label: "Còn phải thu", value: formatMoney(total.remaining), icon: Clock },
              ]),
        { label: "Đã thu", value: formatMoney(total.paid), icon: CoinsHand },
        {
            label: fee.type === "contribution" ? "Hộ đã đóng góp" : "Hộ đã nộp đủ",
            value: `${total.completed}/${fee.charges.length}`,
            icon: Users01,
        },
    ];
    return <MetricGrid metrics={metrics} />;
};

const FeeLedgerView = ({ readOnly = false }: { readOnly?: boolean }) => {
    const vm = useFeeLedgerViewModel();
    const title = readOnly ? "Thống kê thu phí" : "Thu phí";
    const Icon = readOnly ? BarChartSquare02 : CoinsHand;
    const { fee, payment } = vm;
    const isContribution = fee?.type === "contribution";
    const canCollect = payment && (payment.fee.type === "contribution" || payment.row.remaining > 0);

    return (
        <PageContainer>
            <PageHeader title={title} />
            {vm.error ? (
                <StatusView icon={Icon} title="Không tải được dữ liệu thu phí" description={vm.error} actions={<Button onPress={vm.retry}>Thử lại</Button>} />
            ) : (
                <>
                    <div className="grid gap-3 md:grid-cols-3">
                        <BillingSelect
                            label="Khoản thu"
                            disabled={!vm.fees.length}
                            value={fee?.id ?? ""}
                            onChange={vm.setFeeId}
                            items={vm.fees.map((item) => ({ id: item.id, label: `${item.name} · ${formatPeriod(item.period)}` }))}
                        />
                        <Input label="Tìm hộ khẩu hoặc căn hộ" icon={SearchLg} value={vm.search} onChange={vm.setSearch} />
                        <BillingSelect label="Trạng thái" items={statuses} value={vm.status} onChange={vm.setStatus} />
                    </div>
                    {fee && <FeeTotals fee={fee} />}
                    <ListTableCard aria-busy={vm.loading}>
                        <TableCard.Header title="Danh sách hộ theo đợt thu" badge={vm.loading ? undefined : String(vm.rows.length)} />
                        <BillingTable
                            title="Danh sách hộ theo đợt thu"
                            columns={readOnly ? columns : [...columns, ""]}
                            loading={vm.loading}
                            empty={
                                fee ? (
                                    <TableEmptyState
                                        icon={SearchLg}
                                        title="Không tìm thấy hộ phù hợp"
                                        actions={
                                            <Button color="secondary" onPress={vm.clearFilters}>
                                                Xóa bộ lọc
                                            </Button>
                                        }
                                    />
                                ) : (
                                    <TableEmptyState
                                        icon={Icon}
                                        title="Chưa có khoản thu"
                                        description={readOnly ? "Thống kê sẽ xuất hiện khi có đợt thu." : "Tạo đợt thu trước khi ghi nhận thanh toán."}
                                    />
                                )
                            }
                            rows={vm.rows.map((row) => {
                                const status = isContribution
                                    ? row.completed
                                        ? "Đã đóng góp"
                                        : "Chưa đóng góp"
                                    : row.completed
                                      ? "Đã nộp đủ"
                                      : row.paid > 0
                                        ? "Nộp một phần"
                                        : "Chưa nộp";
                                return {
                                    id: row.householdId,
                                    onAction: readOnly ? undefined : () => vm.openPayment(row),
                                    cells: [
                                        row.householdCode,
                                        row.apartmentCode,
                                        isContribution ? "—" : formatMoney(row.due),
                                        formatMoney(row.paid),
                                        isContribution ? "—" : formatMoney(row.remaining),
                                        <BadgeWithDot type="modern" size="sm" color={row.completed ? "success" : "gray"}>
                                            {status}
                                        </BadgeWithDot>,
                                        ...(readOnly
                                            ? []
                                            : [
                                                  <Button size="sm" color="secondary" onPress={() => vm.openPayment(row)}>
                                                      {isContribution || row.remaining > 0 ? "Ghi nhận" : "Lịch sử"}
                                                  </Button>,
                                              ]),
                                    ],
                                };
                            })}
                        />
                    </ListTableCard>
                </>
            )}
            {!readOnly && payment && (
                <AppModal
                    isOpen={vm.isOpen}
                    onClose={vm.close}
                    isBusy={vm.busy}
                    icon={CoinsHand}
                    size="md"
                    title={canCollect ? "Ghi nhận thanh toán" : "Lịch sử thanh toán"}
                    description={`${payment.fee.name} · ${payment.row.householdCode} · căn ${payment.row.apartmentCode}`}
                    onSubmit={canCollect ? vm.submit : undefined}
                    footer={
                        <>
                            <Button color="secondary" onPress={vm.close} isDisabled={vm.busy}>
                                {canCollect ? "Hủy" : "Đóng"}
                            </Button>
                            {canCollect && (
                                <Button type="submit" isLoading={vm.busy}>
                                    Ghi nhận
                                </Button>
                            )}
                        </>
                    }
                >
                    {canCollect && (
                        <Input
                            label="Số tiền (đ)"
                            inputMode="numeric"
                            isRequired
                            isDisabled={vm.busy}
                            isInvalid={!!vm.errors.amount}
                            hint={vm.errors.amount ?? (payment.fee.type !== "contribution" ? `Còn phải thu ${formatMoney(payment.row.remaining)}` : undefined)}
                            value={vm.amount}
                            onChange={vm.setAmount}
                        />
                    )}
                    <section className="border-t border-secondary pt-4 text-sm">
                        <h3 className="font-semibold text-primary">Các lần đã nộp</h3>
                        {payment.entries.length ? (
                            <ul className="mt-2 max-h-48 space-y-2 overflow-y-auto">
                                {payment.entries.map((entry) => (
                                    <li key={entry.id} className="flex justify-between gap-3 text-secondary">
                                        <time dateTime={entry.at}>{paymentDate.format(new Date(entry.at))}</time>
                                        <span>{formatMoney(entry.amount)}</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="mt-2 text-tertiary">Chưa có thanh toán.</p>
                        )}
                    </section>
                </AppModal>
            )}
        </PageContainer>
    );
};

export const CollectionsView = () => <FeeLedgerView />;
export const ReportsView = () => <FeeLedgerView readOnly />;
