import { useState } from "react";
import { createPortal } from "react-dom";
import { Bank, BellRinging01, CheckCircle, Globe01, Mail01, Printer, SearchLg, SlashCircle01 } from "@untitledui/icons";
import { EmptyValue } from "@/components/ui/empty-value";
import { InlineMeta } from "@/components/ui/inline-meta";
import { MetricGrid } from "@/components/ui/metric-grid";
import { AppModal } from "@/components/ui/modals/app-modal";
import { ConfirmDialog } from "@/components/ui/modals/confirm-dialog";
import { orEmpty } from "@/components/ui/or-empty";
import { PageContainer, PageHeader } from "@/components/ui/page-header";
import { StatusView } from "@/components/ui/status-view";
import { PaginatedTableCardRoot } from "@/components/ui/table/paginated-table-card-root";
import { TableEmptyState } from "@/components/ui/table/table-empty-state";
import { TableCard } from "@/components/untitledui/application/table/table";
import { TabList, Tabs } from "@/components/untitledui/application/tabs/tabs";
import { BadgeWithDot } from "@/components/untitledui/base/badges/badges";
import { Button } from "@/components/untitledui/base/buttons/button";
import { Input } from "@/components/untitledui/base/input/input";
import { ComboBox } from "@/components/untitledui/base/select/combobox";
import { Select } from "@/components/untitledui/base/select/select";
import { formatMoney, formatPeriod, formatReceiptNo } from "../models/billing.model";
import { NOTICE_STATUSES, type NoticeStatus, ONLINE_PAYMENT_STATUSES, type OnlinePaymentStatus } from "../models/notice.model";
import { NOTICE_FILTERS, useNoticesViewModel } from "../viewmodels/use-notices-view-model";
import { useOnlinePaymentsViewModel } from "../viewmodels/use-online-payments-view-model";
import { usePaymentSettingsViewModel } from "../viewmodels/use-payment-settings-view-model";
import { BillingSelect } from "./billing-select";
import { BillingTable } from "./billing-table";
import { NoticeDocument } from "./notice-document";
import { PaymentSettingsModal } from "./payment-settings-modal";
import "./receipt-print.css";

type Tab = "notices" | "online";
const dateTime = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
const noticeColumns = ["Căn hộ", "Chủ hộ", "Email", "Còn phải nộp", "Trạng thái", "Đã báo", "Đã nhắc", "Lần gửi gần nhất", "Kết quả gửi", ""];
const onlineColumns = ["Thời điểm", "Mã giao dịch", "Số tiền", "Nội dung", "Trạng thái", "Biên lai", "Căn hộ", "Khoản thu", "Kỳ thu", "Ghi chú", ""];
const SEND_COLORS: Record<NoticeStatus, "success" | "error" | "gray"> = { sent: "success", failed: "error", skipped: "gray" };
const ONLINE_COLORS: Record<OnlinePaymentStatus, "success" | "warning" | "gray"> = { matched: "success", unmatched: "warning", ignored: "gray" };

/** Ô chọn đợt thu dùng chung cho hai tab. */
const FeePicker = ({ picker }: { picker: ReturnType<typeof useNoticesViewModel> | ReturnType<typeof useOnlinePaymentsViewModel>["picker"] }) => (
    <ComboBox
        label="Đợt thu"
        shortcut={false}
        placeholder={picker.feeOptionsLoading ? "Đang tải…" : "Gõ để tìm đợt thu…"}
        isDisabled={!picker.hasFees}
        items={picker.feeOptions}
        selectedKey={picker.feeId || null}
        inputValue={picker.feeInput}
        onInputChange={picker.setFeeInput}
        onSelectionChange={(key) => key != null && picker.selectFee(String(key))}
    >
        {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
    </ComboBox>
);

const NoticesTab = ({ onOpenSettings }: { onOpenSettings: () => void }) => {
    const vm = useNoticesViewModel();
    const { notices } = vm;
    const sendingAll = vm.sending && !vm.sending.item;
    const reminder = vm.sending?.kind === "reminder";

    if (vm.error)
        return <StatusView icon={Mail01} title="Không tải được phiếu thông báo" description={vm.error} actions={<Button onPress={vm.retry}>Thử lại</Button>} />;

    return (
        <>
            <div className="grid gap-3 md:grid-cols-3">
                <FeePicker picker={vm} />
                <Input label="Tìm căn hộ, hộ khẩu, chủ hộ" icon={SearchLg} value={vm.search} onChange={vm.setSearch} />
                <BillingSelect label="Hiển thị" items={NOTICE_FILTERS} value={vm.filter} onChange={vm.setFilter} />
            </div>
            {notices && !vm.bank && (
                <div className="-mt-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-secondary bg-secondary px-4 py-3 text-sm">
                    <span className="text-secondary">Chưa cấu hình tài khoản nhận tiền: phiếu thông báo sẽ không có mã VietQR.</span>
                    <Button size="sm" color="secondary" iconLeading={Bank} onPress={onOpenSettings}>
                        Cấu hình
                    </Button>
                </div>
            )}
            <MetricGrid
                metrics={[
                    { label: "Căn còn phải nộp", value: vm.unpaidCount, icon: Mail01 },
                    { label: "Căn đã quá hạn", value: vm.overdueCount, icon: BellRinging01 },
                    { label: "Chủ hộ chưa có email", value: vm.missingEmail, icon: SlashCircle01 },
                ]}
            />
            <PaginatedTableCardRoot aria-busy={vm.loading} pagination={vm.pagination}>
                <TableCard.Header
                    title="Phiếu thông báo"
                    badge={vm.loading ? undefined : String(vm.items.length)}
                    description="Email gửi tới chủ hộ; căn chưa có email vẫn được ghi lại để in phiếu giấy."
                    contentTrailing={
                        <div className="flex flex-wrap gap-2">
                            <Button size="sm" color="secondary" iconLeading={Printer} isDisabled={!vm.items.length} onPress={() => vm.print(vm.items)}>
                                In {vm.items.length} phiếu
                            </Button>
                            <Button
                                size="sm"
                                color="secondary"
                                iconLeading={BellRinging01}
                                isDisabled={!vm.overdueCount}
                                onPress={() => vm.startSend("reminder")}
                            >
                                Nhắc nợ quá hạn
                            </Button>
                            <Button size="sm" iconLeading={Mail01} isDisabled={!vm.unpaidCount} onPress={() => vm.startSend("notice")}>
                                Gửi thông báo
                            </Button>
                        </div>
                    }
                />
                <BillingTable
                    title="Phiếu thông báo"
                    columns={noticeColumns}
                    loading={vm.loading}
                    empty={
                        vm.hasFees ? (
                            <TableEmptyState
                                icon={CheckCircle}
                                title="Không có căn nào"
                                description="Các căn trong bộ lọc đã nộp đủ hoặc không khớp tìm kiếm."
                            />
                        ) : (
                            <TableEmptyState icon={Mail01} title="Chưa có đợt thu" />
                        )
                    }
                    rows={vm.pageItems.map((item) => ({
                        id: item.chargeId,
                        onAction: () => vm.openPreview(item),
                        cells: [
                            item.apartmentCode,
                            orEmpty(item.headName || item.owner),
                            item.email || <EmptyValue label="Chưa có email" />,
                            formatMoney(item.remaining),
                            item.remaining === 0 ? (
                                <BadgeWithDot type="modern" size="sm" color="success">
                                    Đã nộp đủ
                                </BadgeWithDot>
                            ) : item.overdue ? (
                                <BadgeWithDot type="modern" size="sm" color="error">
                                    Quá hạn
                                </BadgeWithDot>
                            ) : (
                                <BadgeWithDot type="modern" size="sm" color="warning">
                                    Chưa nộp đủ
                                </BadgeWithDot>
                            ),
                            orEmpty(item.history.notices, { zeroIsEmpty: true }),
                            orEmpty(item.history.reminders, { zeroIsEmpty: true }),
                            item.history.lastSentAt ? dateTime.format(new Date(item.history.lastSentAt)) : <EmptyValue />,
                            item.history.lastStatus ? (
                                <BadgeWithDot type="modern" size="sm" color={SEND_COLORS[item.history.lastStatus]}>
                                    {NOTICE_STATUSES[item.history.lastStatus]}
                                </BadgeWithDot>
                            ) : (
                                <EmptyValue />
                            ),
                            <Button size="sm" color="secondary" onPress={() => vm.openPreview(item)}>
                                Xem phiếu
                            </Button>,
                        ],
                    }))}
                />
            </PaginatedTableCardRoot>

            {notices && vm.preview && (
                <AppModal
                    isOpen
                    onClose={vm.closePreview}
                    icon={Mail01}
                    size="lg"
                    scrollBody
                    title="Phiếu thông báo"
                    description={<InlineMeta items={[`Căn ${vm.preview.apartmentCode}`, notices.fee.name, `Kỳ ${formatPeriod(notices.fee.period)}`]} />}
                    footer={
                        <>
                            <Button
                                color="secondary"
                                iconLeading={vm.preview.overdue ? BellRinging01 : Mail01}
                                isDisabled={!vm.preview.remaining}
                                onPress={() => vm.startSend(vm.preview!.overdue ? "reminder" : "notice", vm.preview)}
                            >
                                {vm.preview.overdue ? "Gửi nhắc nợ" : "Gửi email"}
                            </Button>
                            <Button iconLeading={Printer} onPress={() => vm.print([vm.preview!])}>
                                In phiếu
                            </Button>
                        </>
                    }
                >
                    <NoticeDocument notices={notices} item={vm.preview} />
                </AppModal>
            )}
            <ConfirmDialog
                isOpen={!!vm.sending}
                onClose={vm.cancelSend}
                onConfirm={vm.confirmSend}
                isLoading={vm.busy}
                icon={reminder ? BellRinging01 : Mail01}
                tone={reminder ? "warning" : "default"}
                title={reminder ? "Gửi email nhắc nợ quá hạn?" : "Gửi email thông báo thu phí?"}
                description={
                    sendingAll
                        ? `Gửi tới chủ hộ của ${reminder ? vm.overdueCount + " căn đã quá hạn" : vm.unpaidCount + " căn còn phải nộp"} trong đợt. ${
                              vm.missingEmail ? `${vm.missingEmail} căn chưa có email sẽ được ghi là chưa gửi.` : ""
                          }`
                        : `Gửi tới ${vm.sending?.item?.email || "chủ hộ"} của căn ${vm.sending?.item?.apartmentCode}.`
                }
                confirmLabel="Gửi"
            />
            {notices &&
                vm.printing &&
                createPortal(
                    <div className="receipt-print">
                        {vm.printing.map((item) => (
                            <div key={item.chargeId} className="notice-print-page">
                                <NoticeDocument notices={notices} item={item} />
                            </div>
                        ))}
                    </div>,
                    document.body,
                )}
        </>
    );
};

const OnlinePaymentsTab = () => {
    const vm = useOnlinePaymentsViewModel(true);
    const payment = vm.action?.payment;
    const assigning = vm.action?.type === "assign";

    if (vm.error)
        return (
            <StatusView
                icon={Globe01}
                title="Không tải được giao dịch trực tuyến"
                description={vm.error}
                actions={<Button onPress={vm.retry}>Thử lại</Button>}
            />
        );

    return (
        <>
            <div className="grid gap-3 md:grid-cols-3">
                <BillingSelect label="Trạng thái" items={vm.statusItems} value={vm.status} onChange={vm.setStatus} />
            </div>
            <PaginatedTableCardRoot aria-busy={vm.loading} pagination={vm.pagination}>
                <TableCard.Header
                    title="Giao dịch từ cổng thanh toán"
                    badge={vm.loading ? undefined : String(vm.items.length)}
                    description="Giao dịch có mã đối chiếu đúng và không vượt số còn phải thu được tự ghi nhận. Các giao dịch còn lại chờ kế toán xử lý."
                />
                <BillingTable
                    title="Giao dịch từ cổng thanh toán"
                    columns={onlineColumns}
                    loading={vm.loading}
                    empty={<TableEmptyState icon={Globe01} title="Không có giao dịch" />}
                    rows={vm.pageItems.map((item) => ({
                        id: item.id,
                        cells: [
                            dateTime.format(new Date(item.paidAt)),
                            item.externalId,
                            formatMoney(item.amount),
                            <span className="font-mono text-xs">{item.content}</span>,
                            <BadgeWithDot type="modern" size="sm" color={ONLINE_COLORS[item.status]}>
                                {ONLINE_PAYMENT_STATUSES[item.status]}
                            </BadgeWithDot>,
                            item.payment ? formatReceiptNo(item.payment.receiptNo) : <EmptyValue />,
                            orEmpty(item.payment?.apartmentCode),
                            orEmpty(item.payment?.feeName),
                            item.payment ? formatPeriod(item.payment.period) : <EmptyValue />,
                            orEmpty(item.note),
                            item.status === "unmatched" ? (
                                <div className="flex gap-3">
                                    <Button size="sm" color="secondary" onPress={() => vm.startAssign(item)}>
                                        Gán căn
                                    </Button>
                                    <Button size="sm" color="link-gray" onPress={() => vm.startIgnore(item)}>
                                        Bỏ qua
                                    </Button>
                                </div>
                            ) : null,
                        ],
                    }))}
                />
            </PaginatedTableCardRoot>
            {payment && (
                <AppModal
                    isOpen
                    onClose={vm.close}
                    isBusy={vm.busy}
                    icon={assigning ? CheckCircle : SlashCircle01}
                    size="md"
                    title={assigning ? "Gán giao dịch vào căn hộ" : "Bỏ qua giao dịch"}
                    description={<InlineMeta items={[formatMoney(payment.amount), payment.externalId, `“${payment.content}”`]} />}
                    onSubmit={vm.submit}
                    footer={
                        <>
                            <Button color="secondary" onPress={vm.close} isDisabled={vm.busy}>
                                Hủy
                            </Button>
                            <Button type="submit" isLoading={vm.busy}>
                                {assigning ? "Ghi nhận" : "Bỏ qua"}
                            </Button>
                        </>
                    }
                >
                    {assigning ? (
                        <>
                            {payment.note && <p className="text-sm text-tertiary">Lý do chưa khớp: {payment.note}</p>}
                            <FeePicker picker={vm.picker} />
                            <BillingSelect
                                label="Căn hộ"
                                items={vm.apartmentItems}
                                value={vm.apartmentId}
                                onChange={vm.setApartmentId}
                                disabled={vm.apartmentsLoading || vm.busy}
                                error={vm.errors.apartmentId}
                            />
                        </>
                    ) : (
                        <Input
                            label="Ghi chú"
                            placeholder="Ví dụ: chuyển nhầm, đã hoàn tiền…"
                            isDisabled={vm.busy}
                            isInvalid={!!vm.errors.note}
                            hint={vm.errors.note}
                            value={vm.note}
                            onChange={vm.setNote}
                        />
                    )}
                </AppModal>
            )}
        </>
    );
};

/** Thông báo thu phí, mã VietQR, nhắc nợ và thanh toán trực tuyến (UC-17, UC-18, UC-24, UC-25, UC-26). */
export const NoticesView = () => {
    const [tab, setTab] = useState<Tab>("notices");
    const settings = usePaymentSettingsViewModel();
    const pending = useOnlinePaymentsViewModel(true).pendingCount;

    return (
        <PageContainer>
            <PageHeader
                title="Thông báo phí"
                description="In phiếu thông báo kèm mã VietQR, gửi email thông báo và nhắc nợ, xử lý thanh toán trực tuyến."
                actions={
                    <Button color="secondary" iconLeading={Bank} onPress={settings.open}>
                        Tài khoản nhận tiền
                    </Button>
                }
            />
            <Tabs selectedKey={tab} onSelectionChange={(key) => setTab(key as Tab)}>
                <TabList
                    type="underline"
                    size="sm"
                    items={[
                        { id: "notices", label: "Phiếu thông báo" },
                        { id: "online", label: "Thanh toán trực tuyến", badge: pending || undefined },
                    ]}
                    className="overflow-x-auto"
                />
            </Tabs>
            {tab === "notices" ? <NoticesTab onOpenSettings={settings.open} /> : <OnlinePaymentsTab />}
            <PaymentSettingsModal vm={settings} />
        </PageContainer>
    );
};
