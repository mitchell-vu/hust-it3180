import { Bank } from "@untitledui/icons";
import { AppModal } from "@/components/ui/modals/app-modal";
import { Button } from "@/components/untitledui/base/buttons/button";
import { Input } from "@/components/untitledui/base/input/input";
import type { usePaymentSettingsViewModel } from "../viewmodels/use-payment-settings-view-model";
import { BillingSelect } from "./billing-select";

/** Hộp thoại cấu hình tài khoản nhận tiền cho mã VietQR (UC-25). */
export const PaymentSettingsModal = ({ vm }: { vm: ReturnType<typeof usePaymentSettingsViewModel> }) => {
    const disabled = vm.busy || vm.loading;
    return (
        <AppModal
            isOpen={vm.isOpen}
            onClose={vm.close}
            isBusy={vm.busy}
            icon={Bank}
            size="md"
            title="Tài khoản nhận tiền"
            description="In trên phiếu thông báo và dùng để tạo mã VietQR theo số còn phải nộp của từng căn."
            onSubmit={vm.save}
            footer={
                <>
                    <Button color="secondary" onPress={vm.close} isDisabled={vm.busy}>
                        Hủy
                    </Button>
                    <Button type="submit" isLoading={vm.busy} isDisabled={vm.loading}>
                        Lưu
                    </Button>
                </>
            }
        >
            {vm.loadError ? (
                <p className="text-sm text-error-primary">Không tải được cấu hình: {vm.loadError}</p>
            ) : (
                <>
                    <BillingSelect label="Ngân hàng" items={vm.bankItems} value={vm.bankChoice} onChange={vm.chooseBank} />
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Input
                            label="Mã BIN (NAPAS)"
                            inputMode="numeric"
                            isRequired
                            isDisabled={disabled}
                            isInvalid={!!vm.errors.bankBin}
                            hint={vm.errors.bankBin}
                            value={vm.draft.bankBin}
                            onChange={(bankBin) => vm.change({ bankBin })}
                        />
                        <Input
                            label="Tên ngân hàng"
                            isRequired
                            isDisabled={disabled}
                            isInvalid={!!vm.errors.bankName}
                            hint={vm.errors.bankName}
                            value={vm.draft.bankName}
                            onChange={(bankName) => vm.change({ bankName })}
                        />
                    </div>
                    <Input
                        label="Số tài khoản"
                        isRequired
                        isDisabled={disabled}
                        isInvalid={!!vm.errors.accountNo}
                        hint={vm.errors.accountNo}
                        value={vm.draft.accountNo}
                        onChange={(accountNo) => vm.change({ accountNo })}
                    />
                    <Input
                        label="Tên chủ tài khoản"
                        isRequired
                        isDisabled={disabled}
                        isInvalid={!!vm.errors.accountName}
                        hint={vm.errors.accountName ?? "Viết hoa không dấu, đúng như tên in trên tài khoản."}
                        value={vm.draft.accountName}
                        onChange={(accountName) => vm.change({ accountName })}
                    />
                </>
            )}
        </AppModal>
    );
};
