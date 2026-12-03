import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { Printer, ReceiptCheck } from "@untitledui/icons";
import { AppModal } from "@/components/ui/modals/app-modal";
import { Button } from "@/components/untitledui/base/buttons/button";
import { type Receipt, formatMoney, formatPeriod, formatReceiptNo } from "../models/billing.model";
import { type ReceiptTarget, useReceiptViewModel } from "../viewmodels/use-receipt-view-model";
import "./receipt-print.css";

const receiptDate = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

const Line = ({ label, children }: { label: string; children: ReactNode }) => (
    <div className="grid grid-cols-[9rem_1fr] gap-2 py-1">
        <dt className="text-tertiary">{label}</dt>
        <dd className="font-medium text-primary">{children}</dd>
    </div>
);

/** Nội dung biên lai, dùng cho cả bản xem trong modal và bản in. */
const ReceiptDocument = ({ receipt }: { receipt: Receipt }) => (
    <article className="relative text-sm">
        <header className="text-center">
            <p className="text-xs font-semibold tracking-wide text-tertiary uppercase">Ban quản trị chung cư BlueMoon</p>
            <h2 className="mt-1 text-lg font-bold text-primary uppercase">Biên lai thu tiền</h2>
            <p className="text-tertiary">Số {formatReceiptNo(receipt.receiptNo)}</p>
            <p className="text-tertiary">Ngày {receiptDate.format(new Date(receipt.at))}</p>
        </header>
        <dl className="mt-4">
            <Line label="Người nộp">{receipt.payer}</Line>
            <Line label="Căn hộ">{receipt.apartmentCode}</Line>
            {receipt.householdCode && <Line label="Hộ khẩu">{receipt.householdCode}</Line>}
            {receipt.owner && <Line label="Chủ sở hữu">{receipt.owner}</Line>}
            <Line label="Khoản thu">{receipt.fee.name}</Line>
            <Line label="Kỳ thu">{formatPeriod(receipt.fee.period)}</Line>
            <Line label="Số tiền">{formatMoney(receipt.amount)}</Line>
            <Line label="Bằng chữ">
                <span className="italic">{receipt.amountInWords}</span>
            </Line>
            {receipt.note && <Line label="Ghi chú">{receipt.note}</Line>}
        </dl>
        {receipt.voided && (
            <p className="mt-3 rounded-md border border-error_subtle px-3 py-2 text-error-primary">
                Đã huỷ lúc {receiptDate.format(new Date(receipt.voided.at))}
                {receipt.voidedBy && ` bởi ${receipt.voidedBy}`}. Lý do: {receipt.voided.reason}
            </p>
        )}
        <footer className="mt-6 grid grid-cols-2 text-center">
            <div>
                <p className="font-semibold text-primary">Người nộp tiền</p>
                <p className="mt-12 text-secondary">{receipt.payer}</p>
            </div>
            <div>
                <p className="font-semibold text-primary">Người thu tiền</p>
                <p className="mt-12 text-secondary">{receipt.collectedBy}</p>
            </div>
        </footer>
    </article>
);

interface ReceiptModalProps {
    /** Lần nộp cần xem; `undefined` = modal đóng. */
    target: ReceiptTarget | undefined;
    onClose: () => void;
}

/** Xem và in biên lai của một lần nộp (UC-19). */
export const ReceiptModal = ({ target, onClose }: ReceiptModalProps) => {
    const vm = useReceiptViewModel(target);
    const { receipt } = vm;

    return (
        <>
            <AppModal
                isOpen={!!target}
                onClose={onClose}
                icon={ReceiptCheck}
                size="md"
                scrollBody
                title="Biên lai thu tiền"
                description={receipt ? formatReceiptNo(receipt.receiptNo) : undefined}
                footer={
                    <>
                        <Button color="secondary" onPress={onClose}>
                            Đóng
                        </Button>
                        <Button iconLeading={Printer} onPress={vm.print} isDisabled={!receipt}>
                            In biên lai
                        </Button>
                    </>
                }
            >
                {receipt ? (
                    <ReceiptDocument receipt={receipt} />
                ) : vm.error ? (
                    <div className="flex flex-col items-start gap-3 text-sm">
                        <p className="text-error-primary">Không tải được biên lai: {vm.error}</p>
                        <Button size="sm" color="secondary" onPress={vm.retry}>
                            Thử lại
                        </Button>
                    </div>
                ) : (
                    <p className="text-sm text-tertiary">Đang tải biên lai…</p>
                )}
            </AppModal>
            {target &&
                receipt &&
                createPortal(
                    <div className="receipt-print">
                        <ReceiptDocument receipt={receipt} />
                    </div>,
                    document.body,
                )}
        </>
    );
};
