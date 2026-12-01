import type { FC, ReactNode } from "react";
import { Button } from "@/components/untitledui/base/buttons/button";
import { AppModal } from "./app-modal";

interface ConfirmDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    description: ReactNode;
    icon: FC<{ className?: string }>;
    confirmLabel: string;
    /** `destructive` cho thao tác không hoàn tác được (xoá). */
    tone?: "default" | "warning" | "destructive";
    isLoading?: boolean;
}

/** Hộp thoại xác nhận trước khi thực hiện thao tác quan trọng. */
export const ConfirmDialog = ({ isOpen, onClose, onConfirm, title, description, icon, confirmLabel, tone = "default", isLoading }: ConfirmDialogProps) => (
    <AppModal
        isOpen={isOpen}
        onClose={onClose}
        isBusy={isLoading}
        title={title}
        description={description}
        icon={icon}
        iconColor={tone === "destructive" ? "error" : tone === "warning" ? "warning" : "gray"}
        footer={
            <>
                <Button color="secondary" size="md" onPress={onClose} isDisabled={isLoading}>
                    Huỷ
                </Button>

                <Button
                    color={tone === "destructive" ? "primary-destructive" : "primary"}
                    size="md"
                    onPress={onConfirm}
                    isLoading={isLoading}
                    showTextWhileLoading
                >
                    {confirmLabel}
                </Button>
            </>
        }
    />
);
