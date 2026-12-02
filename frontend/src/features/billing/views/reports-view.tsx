import { AlertCircle, BarChartSquare02, Clock, CoinsHand, Download01, HeartHand, ReceiptCheck } from "@untitledui/icons";
import { MetricGrid } from "@/components/ui/metric-grid";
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
import { formatPercent } from "../models/billing-report.model";
import { FEE_TYPES, formatDate, formatMoney, formatPeriod, getRowStatus } from "../models/billing.model";
import { REPORT_TABS, type ReportTab, useReportsViewModel } from "../viewmodels/use-reports-view-model";
import { BillingSelect } from "./billing-select";
import { BillingTable } from "./billing-table";

const feeColumns = ["Khoản thu", "Loại", "Kỳ thu", "Hạn nộp", "Phải thu", "Đã thu", "Còn lại", "Tỉ lệ căn hoàn thành", "Quá hạn"];
const debtColumns = ["Căn hộ", "Hộ khẩu", "Khoản thu", "Kỳ thu", "Hạn nộp", "Còn nợ", "Trạng thái"];
const statementColumns = ["Khoản thu", "Loại", "Kỳ thu", "Hạn nộp", "Phải thu", "Đã thu", "Còn lại", "Trạng thái"];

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
    const statementTotals = vm.statement.reduce(
        (sum, row) => ({ due: sum.due + row.due, paid: sum.paid + row.paid, remaining: sum.remaining + row.remaining }),
        { due: 0, paid: 0, remaining: 0 },
    );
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
                    <div className="grid gap-3 md:grid-cols-3">
                        <BillingSelect label="Kỳ thu" items={vm.periodItems} value={vm.period} onChange={vm.setPeriod} />
                        <BillingSelect label="Loại khoản thu" items={vm.typeItems} value={vm.type} onChange={vm.setType} />
                    </div>
                    <MetricGrid
                        metrics={[
                            { label: "Phí bắt buộc phải thu", value: formatMoney(totals.due), icon: ReceiptCheck },
                            { label: "Đã thu (gồm đóng góp)", value: formatMoney(totals.paid), icon: CoinsHand },
                            { label: "Còn phải thu", value: formatMoney(totals.remaining), icon: Clock },
                            { label: "Lượt căn quá hạn", value: totals.overdue, icon: AlertCircle },
                        ]}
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
                                        fee.type === "contribution" ? "—" : formatMoney(due),
                                        formatMoney(paid),
                                        fee.type === "contribution" ? "—" : formatMoney(remaining),
                                        <CompletionRate completed={completed} count={count} contribution={fee.type === "contribution"} />,
                                        overdue ? (
                                            <BadgeWithDot type="modern" size="sm" color="error">
                                                {overdue} căn
                                            </BadgeWithDot>
                                        ) : (
                                            "—"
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
                                            row.householdCode || "—",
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

                    {vm.tab === "apartment" && (
                        <>
                            <div className="grid gap-3 md:grid-cols-3">
                                <div className="md:col-span-2">
                                    <BillingSelect
                                        label="Căn hộ"
                                        items={vm.apartments}
                                        value={vm.apartment?.id ?? ""}
                                        disabled={!vm.apartments.length}
                                        onChange={vm.setApartmentId}
                                    />
                                </div>
                            </div>
                            <PaginatedTableCardRoot aria-busy={vm.loading} pagination={vm.statementPage.pagination}>
                                <TableCard.Header
                                    title={vm.apartment ? `Bảng kê căn ${vm.apartment.label}` : "Bảng kê theo căn hộ"}
                                    badge={vm.loading ? undefined : String(vm.statement.length)}
                                    description={`Phải thu ${formatMoney(statementTotals.due)} · đã thu ${formatMoney(statementTotals.paid)} · còn lại ${formatMoney(statementTotals.remaining)}`}
                                />
                                <BillingTable
                                    title="Bảng kê theo căn hộ"
                                    columns={statementColumns}
                                    loading={vm.loading}
                                    empty={empty}
                                    rows={vm.statementPage.items.map((row) => {
                                        const status = getRowStatus(row.fee, row);
                                        const isContribution = row.fee.type === "contribution";
                                        return {
                                            id: row.fee.id,
                                            cells: [
                                                row.fee.name,
                                                FEE_TYPES[row.fee.type],
                                                formatPeriod(row.fee.period),
                                                formatDate(row.fee.dueDate),
                                                isContribution ? "—" : formatMoney(row.due),
                                                formatMoney(row.paid),
                                                isContribution ? "—" : formatMoney(row.remaining),
                                                <BadgeWithDot type="modern" size="sm" color={status.color}>
                                                    {status.label}
                                                </BadgeWithDot>,
                                            ],
                                        };
                                    })}
                                />
                            </PaginatedTableCardRoot>
                        </>
                    )}
                </>
            )}
        </PageContainer>
    );
};
