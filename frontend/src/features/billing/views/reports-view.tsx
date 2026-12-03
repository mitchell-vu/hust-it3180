import { AlertCircle, BarChartSquare02, Calendar, Clock, CoinsHand, Download01, Globe01, HeartHand, ReceiptCheck, XCircle } from "@untitledui/icons";
import { EmptyValue } from "@/components/ui/empty-value";
import { DateField } from "@/components/ui/form/date-field";
import { InlineMeta } from "@/components/ui/inline-meta";
import { MetricGrid } from "@/components/ui/metric-grid";
import { AppModal } from "@/components/ui/modals/app-modal";
import { orEmpty } from "@/components/ui/or-empty";
import { PageContainer, PageHeader } from "@/components/ui/page-header";
import { StatusView } from "@/components/ui/status-view";
import { PaginatedTableCardRoot } from "@/components/ui/table/paginated-table-card-root";
import { TableEmptyState } from "@/components/ui/table/table-empty-state";
import { TableCard } from "@/components/untitledui/application/table/table";
import { TabList, Tabs } from "@/components/untitledui/application/tabs/tabs";
import { BadgeWithDot } from "@/components/untitledui/base/badges/badges";
import { Button } from "@/components/untitledui/base/buttons/button";
import { ProgressBarBase } from "@/components/untitledui/base/progress-indicators/progress-indicators";
import { Tooltip, TooltipTrigger } from "@/components/untitledui/base/tooltip/tooltip";
import { formatPaidAt, formatPercent } from "../models/billing-report.model";
import { FEE_TYPES, PAYMENT_SOURCES, formatDate, formatMoney, formatPeriod, formatReceiptNo, getRowStatus } from "../models/billing.model";
import { REPORT_TABS, type ReportTab, useReportsViewModel } from "../viewmodels/use-reports-view-model";
import { BillingSelect } from "./billing-select";
import { BillingTable } from "./billing-table";
import { ReceiptModal } from "./receipt-modal";

const feeColumns = ["Khoản thu", "Loại", "Kỳ thu", "Hạn nộp", "Phải thu", "Đã thu", "Còn lại", "Tỉ lệ căn hoàn thành", "Quá hạn"];
const debtColumns = ["Căn hộ", "Hộ khẩu", "Khoản thu", "Kỳ thu", "Hạn nộp", "Còn nợ", "Trạng thái"];
const statementColumns = ["Kỳ thu", "Khoản thu", "Loại", "Hạn nộp", "Phải thu", "Đã thu", "Còn lại", "Trạng thái", "Lần nộp", ""];
const dayColumns = ["Ngày thu", "Số giao dịch", "Số tiền"];
const reconciliationColumns = ["Số biên lai", "Thời điểm thu", "Căn hộ", "Khoản thu", "Kỳ thu", "Người nộp", "Số tiền", "Hình thức", "Người thu", "Trạng thái"];
const paymentDate = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

/** Thanh tỉ lệ chỉ hiện phần trăm; số căn cụ thể nằm trong tooltip. */
const CompletionRate = ({ completed, count, contribution }: { completed: number; count: number; contribution: boolean }) => (
    <Tooltip title={`${completed}/${count} căn ${contribution ? "đã đóng góp" : "đã nộp đủ"}`} placement="top">
        <TooltipTrigger className="flex w-full min-w-32 items-center gap-2 rounded-md py-4 text-left outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2">
            <ProgressBarBase value={completed} max={Math.max(count, 1)} />
            <span className="w-10 shrink-0 text-sm font-medium text-secondary">{formatPercent(completed, count)}</span>
        </TooltipTrigger>
    </Tooltip>
);

export const ReportsView = () => {
    const vm = useReportsViewModel();
    const { totals } = vm;
    const { statementTotals } = vm;
    const empty = <TableEmptyState icon={BarChartSquare02} title="Chưa có số liệu" description="Thống kê sẽ xuất hiện khi có đợt thu phù hợp với bộ lọc." />;

    return (
        <PageContainer>
            <PageHeader
                title="Thống kê"
                description="Tổng hợp tình hình thu phí, công nợ và bảng kê theo từng căn hộ."
                actions={
                    <Button color="secondary" iconLeading={Download01} onPress={vm.exportCsv} isDisabled={vm.loading || !!vm.error}>
                        Xuất CSV
                    </Button>
                }
            />
            {vm.error ? (
                <StatusView
                    icon={BarChartSquare02}
                    title="Không tải được thống kê"
                    description={vm.error}
                    actions={<Button onPress={vm.retry}>Thử lại</Button>}
                />
            ) : (
                <>
                    {vm.tab === "apartment" ? (
                        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                            <BillingSelect
                                label="Căn hộ"
                                items={vm.apartments}
                                value={vm.apartment?.id ?? ""}
                                disabled={!vm.apartments.length}
                                onChange={vm.setApartmentId}
                            />
                            <BillingSelect label="Từ kỳ" items={vm.fromItems} value={vm.fromPeriod} onChange={vm.setFromPeriod} />
                            <BillingSelect label="Đến kỳ" items={vm.toItems} value={vm.toPeriod} onChange={vm.setToPeriod} error={vm.rangeError} />
                            <BillingSelect label="Loại khoản thu" items={vm.typeItems} value={vm.type} onChange={vm.setType} />
                        </div>
                    ) : vm.tab === "payments" ? (
                        <div className="grid gap-3 md:grid-cols-3">
                            <DateField required label="Từ ngày" value={vm.range.from} onChange={vm.setFrom} />
                            <DateField required label="Đến ngày" value={vm.range.to} onChange={vm.setTo} error={vm.dateRangeError} />
                            <BillingSelect label="Loại khoản thu" items={vm.typeItems} value={vm.type} onChange={vm.setType} />
                        </div>
                    ) : (
                        <div className="grid gap-3 md:grid-cols-3">
                            <BillingSelect label="Kỳ thu" items={vm.periodItems} value={vm.period} onChange={vm.setPeriod} />
                            <BillingSelect label="Loại khoản thu" items={vm.typeItems} value={vm.type} onChange={vm.setType} />
                        </div>
                    )}
                    <MetricGrid
                        metrics={
                            vm.tab === "apartment"
                                ? [
                                      { label: "Phí bắt buộc phải thu", value: formatMoney(statementTotals.due), icon: ReceiptCheck },
                                      { label: "Đã nộp (gồm đóng góp)", value: formatMoney(statementTotals.paid), icon: CoinsHand },
                                      { label: "Còn nợ", value: formatMoney(statementTotals.remaining), icon: Clock },
                                      { label: "Số kỳ thu", value: vm.statementPeriods, icon: Calendar },
                                  ]
                                : vm.tab === "payments"
                                  ? [
                                        { label: "Tổng đã thu", value: formatMoney(vm.paymentReport?.totals.amount ?? 0), icon: CoinsHand },
                                        { label: "Số giao dịch", value: vm.paymentReport?.totals.count ?? 0, icon: ReceiptCheck },
                                        { label: "Thu trực tuyến", value: formatMoney(vm.onlineAmount), icon: Globe01 },
                                        { label: "Giao dịch đã huỷ", value: vm.paymentReport?.totals.voided ?? 0, icon: XCircle },
                                    ]
                                  : [
                                        { label: "Phí bắt buộc phải thu", value: formatMoney(totals.due), icon: ReceiptCheck },
                                        { label: "Đã thu (gồm đóng góp)", value: formatMoney(totals.paid), icon: CoinsHand },
                                        { label: "Còn phải thu", value: formatMoney(totals.remaining), icon: Clock },
                                        { label: "Lượt căn quá hạn", value: totals.overdue, icon: AlertCircle },
                                    ]
                        }
                    />
                    <Tabs selectedKey={vm.tab} onSelectionChange={(key) => vm.setTab(key as ReportTab)}>
                        <TabList type="underline" size="sm" items={REPORT_TABS} className="overflow-x-auto" />
                    </Tabs>

                    {vm.tab === "fees" && (
                        <PaginatedTableCardRoot aria-busy={vm.loading} pagination={vm.summaryPage.pagination}>
                            <TableCard.Header
                                title="Tình hình thu theo khoản thu"
                                badge={vm.loading ? undefined : String(vm.summaries.length)}
                                description={totals.contributed ? `Đóng góp tự nguyện đã nhận: ${formatMoney(totals.contributed)}` : undefined}
                            />
                            <BillingTable
                                title="Tình hình thu theo khoản thu"
                                columns={feeColumns}
                                loading={vm.loading}
                                empty={empty}
                                rows={vm.summaryPage.items.map(({ fee, due, paid, remaining, completed, count, overdue }) => ({
                                    id: fee.id,
                                    cells: [
                                        fee.name,
                                        FEE_TYPES[fee.type],
                                        formatPeriod(fee.period),
                                        formatDate(fee.dueDate),
                                        fee.type === "contribution" ? <EmptyValue /> : formatMoney(due),
                                        formatMoney(paid),
                                        fee.type === "contribution" ? <EmptyValue /> : formatMoney(remaining),
                                        <CompletionRate completed={completed} count={count} contribution={fee.type === "contribution"} />,
                                        overdue ? (
                                            <BadgeWithDot type="modern" size="sm" color="error">
                                                {overdue} căn
                                            </BadgeWithDot>
                                        ) : (
                                            <EmptyValue />
                                        ),
                                    ],
                                }))}
                            />
                        </PaginatedTableCardRoot>
                    )}

                    {vm.tab === "debts" && (
                        <PaginatedTableCardRoot aria-busy={vm.loading} pagination={vm.debtPage.pagination}>
                            <TableCard.Header
                                title="Căn hộ còn nợ phí bắt buộc"
                                badge={vm.loading ? undefined : String(vm.debts.length)}
                                description="Quá hạn xếp trước, sau đó theo hạn nộp."
                            />
                            <BillingTable
                                title="Căn hộ còn nợ phí bắt buộc"
                                columns={debtColumns}
                                loading={vm.loading}
                                empty={<TableEmptyState icon={HeartHand} title="Không có công nợ" description="Mọi căn hộ đã nộp đủ các khoản trong bộ lọc." />}
                                rows={vm.debtPage.items.map((row) => {
                                    const status = getRowStatus(row.fee, row);
                                    return {
                                        id: row.fee.id + row.apartmentId,
                                        onAction: () => {
                                            vm.setApartmentId(row.apartmentId);
                                            vm.setTab("apartment");
                                        },
                                        cells: [
                                            row.apartmentCode,
                                            orEmpty(row.householdCode),
                                            row.fee.name,
                                            formatPeriod(row.fee.period),
                                            formatDate(row.fee.dueDate),
                                            formatMoney(row.remaining),
                                            <BadgeWithDot type="modern" size="sm" color={status.color}>
                                                {status.label}
                                            </BadgeWithDot>,
                                        ],
                                    };
                                })}
                            />
                        </PaginatedTableCardRoot>
                    )}

                    {vm.tab === "payments" && (
                        <>
                            <TableCard.Root>
                                <TableCard.Header
                                    title="Tổng thu theo ngày"
                                    badge={vm.loading ? undefined : String(vm.paymentReport?.byDay.length ?? 0)}
                                    description={
                                        vm.paymentReport?.byCollector.length
                                            ? "Theo người thu: " +
                                              vm.paymentReport.byCollector
                                                  .map((row) => `${row.collectedBy || "Trực tuyến"} ${formatMoney(row.amount)} (${row.count})`)
                                                  .join(" - ")
                                            : undefined
                                    }
                                />
                                <BillingTable
                                    title="Tổng thu theo ngày"
                                    columns={dayColumns}
                                    loading={vm.loading}
                                    empty={
                                        <TableEmptyState
                                            icon={CoinsHand}
                                            title="Không có giao dịch"
                                            description="Chưa ghi nhận khoản nộp nào trong khoảng ngày này."
                                        />
                                    }
                                    rows={(vm.paymentReport?.byDay ?? []).map((row) => ({
                                        id: row.date,
                                        cells: [formatDate(row.date), row.count, formatMoney(row.amount)],
                                    }))}
                                />
                            </TableCard.Root>
                            <PaginatedTableCardRoot aria-busy={vm.loading} pagination={vm.paymentPage.pagination}>
                                <TableCard.Header
                                    title="Giao dịch trong khoảng"
                                    badge={vm.loading ? undefined : String(vm.paymentReport?.items.length ?? 0)}
                                    description="Mới nhất trước. Giao dịch đã huỷ vẫn hiện để đối chiếu nhưng không tính vào tổng."
                                />
                                <BillingTable
                                    title="Giao dịch trong khoảng"
                                    columns={reconciliationColumns}
                                    loading={vm.loading}
                                    empty={<TableEmptyState icon={CoinsHand} title="Không có giao dịch" />}
                                    rows={vm.paymentPage.items.map((row) => ({
                                        id: row.id,
                                        onAction: vm.canViewReceipt ? () => vm.openReceipt(row.fee.id, row) : undefined,
                                        cells: [
                                            formatReceiptNo(row.receiptNo),
                                            formatPaidAt(row.at),
                                            row.apartmentCode,
                                            row.fee.name,
                                            formatPeriod(row.fee.period),
                                            row.payer,
                                            <span className={row.voided ? "text-tertiary line-through" : undefined}>{formatMoney(row.amount)}</span>,
                                            PAYMENT_SOURCES[row.source],
                                            row.collectedBy || "Hệ thống",
                                            row.voided ? (
                                                <BadgeWithDot type="modern" size="sm" color="error">
                                                    Đã huỷ
                                                </BadgeWithDot>
                                            ) : (
                                                <BadgeWithDot type="modern" size="sm" color="success">
                                                    Hợp lệ
                                                </BadgeWithDot>
                                            ),
                                        ],
                                    }))}
                                />
                            </PaginatedTableCardRoot>
                        </>
                    )}

                    {vm.tab === "apartment" && (
                        <>
                            <PaginatedTableCardRoot aria-busy={vm.loading} pagination={vm.statementPage.pagination}>
                                <TableCard.Header
                                    title={vm.apartment ? `Bảng kê căn ${vm.apartment.label}` : "Bảng kê theo căn hộ"}
                                    badge={vm.loading ? undefined : String(vm.statement.length)}
                                    description={`Phải thu ${formatMoney(statementTotals.due)} - Đã thu ${formatMoney(statementTotals.paid)} - Còn lại ${formatMoney(statementTotals.remaining)}`}
                                />
                                <BillingTable
                                    title="Bảng kê theo căn hộ"
                                    columns={statementColumns}
                                    loading={vm.loading}
                                    empty={empty}
                                    rows={vm.statementPage.items.map((row) => {
                                        const status = getRowStatus(row.fee, row);
                                        const isContribution = row.fee.type === "contribution";
                                        const paidCount = row.payments.filter((payment) => !payment.voided).length;
                                        return {
                                            id: row.fee.id,
                                            onAction: () => vm.openPayments(row),
                                            cells: [
                                                formatPeriod(row.fee.period),
                                                row.fee.name,
                                                FEE_TYPES[row.fee.type],
                                                formatDate(row.fee.dueDate),
                                                isContribution ? <EmptyValue /> : formatMoney(row.due),
                                                formatMoney(row.paid),
                                                isContribution ? <EmptyValue /> : formatMoney(row.remaining),
                                                <BadgeWithDot type="modern" size="sm" color={status.color}>
                                                    {status.label}
                                                </BadgeWithDot>,
                                                orEmpty(paidCount, { zeroIsEmpty: true }),
                                                <Button size="sm" color="secondary" onPress={() => vm.openPayments(row)}>
                                                    Chi tiết
                                                </Button>,
                                            ],
                                        };
                                    })}
                                />
                            </PaginatedTableCardRoot>
                        </>
                    )}
                </>
            )}
            {vm.paymentsOf && (
                <AppModal
                    isOpen
                    onClose={vm.closePayments}
                    icon={CoinsHand}
                    size="md"
                    scrollBody
                    title="Các lần nộp"
                    description={
                        <InlineMeta items={[vm.paymentsOf.fee.name, `Kỳ ${formatPeriod(vm.paymentsOf.fee.period)}`, `Căn ${vm.paymentsOf.apartmentCode}`]} />
                    }
                    footer={
                        <Button color="secondary" onPress={vm.closePayments}>
                            Đóng
                        </Button>
                    }
                >
                    {vm.paymentsOf.payments.length ? (
                        <ul className="space-y-3 text-sm">
                            {vm.paymentsOf.payments.map((payment) => (
                                <li key={payment.id} className="flex items-start justify-between gap-3">
                                    <div className="flex min-w-0 flex-col">
                                        <InlineMeta
                                            className={payment.voided ? "text-tertiary line-through" : "font-medium text-primary"}
                                            items={[formatMoney(payment.amount), payment.payer]}
                                        />
                                        <InlineMeta
                                            className="text-tertiary"
                                            items={[
                                                formatReceiptNo(payment.receiptNo),
                                                <time dateTime={payment.at}>{paymentDate.format(new Date(payment.at))}</time>,
                                                payment.note,
                                            ]}
                                        />
                                        {payment.voided && <span className="text-error-primary">Đã huỷ: {payment.voided.reason}</span>}
                                    </div>
                                    {vm.canViewReceipt && (
                                        <Button size="sm" color="link-gray" onPress={() => vm.openReceipt(vm.paymentsOf!.fee.id, payment)}>
                                            Biên lai
                                        </Button>
                                    )}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-tertiary">Chưa có lần nộp nào.</p>
                    )}
                </AppModal>
            )}
            <ReceiptModal target={vm.receipt} onClose={vm.closeReceipt} />
        </PageContainer>
    );
};
