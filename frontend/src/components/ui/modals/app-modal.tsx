import type { FC, FormEvent, ReactNode } from "react";
import { Heading as AriaHeading } from "react-aria-components";
import { Dialog, Modal, ModalOverlay } from "@/components/untitledui/application/modals/modal";
import { CloseButton } from "@/components/untitledui/base/buttons/close-button";
import { FeaturedIcon } from "@/components/untitledui/foundations/featured-icon/featured-icon";
import { cx } from "@/utils/cx";

interface AppModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    description?: ReactNode;
    icon: FC<{ className?: string }>;
    /** Màu icon (kiểu modern). `error` cho thao tác xoá, `warning` cho cảnh báo. */
    iconColor?: "brand" | "gray" | "error" | "warning" | "success";
    /** Nội dung chính (các ô nhập...). */
    children?: ReactNode;
    /** Các nút ở chân modal (dùng Button size="md"); trên desktop, một nút chiếm cả hàng và hai nút chia đều hai cột. */
    footer: ReactNode;
    /** Có truyền thì nội dung + chân modal được bọc trong `<form>` để Enter là submit. */
    onSubmit?: () => void;
    /** Đang xử lý: không cho đóng bằng click ra ngoài / Esc. */
    isBusy?: boolean;
    /** Độ rộng tối đa trên desktop. */
    size?: "sm" | "md" | "lg";
    /** Chỉ cuộn nội dung, giữ tiêu đề và chân modal trong vùng hiển thị. */
    scrollBody?: boolean;
}

/**
 * Khung modal dùng chung, dựng theo đúng markup modal của UntitledUI:
 * nút đóng góc phải, icon modern cỡ md, tiêu đề + mô tả, chân modal lưới 2 cột trên desktop.
 */
export const AppModal = ({
    isOpen,
    onClose,
    title,
    description,
    icon,
    iconColor = "gray",
    children,
    footer,
    onSubmit,
    isBusy,
    size = "sm",
    scrollBody,
}: AppModalProps) => {
    const body = (
        <>
            {children && (
                <div className={cx("flex flex-col gap-4 px-4 pt-5 sm:px-6", scrollBody && "min-h-0 overflow-y-auto overscroll-contain pb-1")}>{children}</div>
            )}
            <div
                className={cx(
                    "z-10 flex flex-1 flex-col-reverse gap-3 p-4 pt-6 *:grow sm:grid sm:grid-cols-2 sm:px-6 sm:pt-8 sm:pb-6 sm:[&>*:only-child]:col-span-full",
                    scrollBody && "flex-none",
                )}
            >
                {footer}
            </div>
        </>
    );

    return (
        <ModalOverlay isOpen={isOpen} onOpenChange={(open) => !open && !isBusy && onClose()} isDismissable={!isBusy} isKeyboardDismissDisabled={isBusy}>
            <Modal className={cx(size === "lg" ? "sm:max-w-180" : size === "md" ? "sm:max-w-140" : "sm:max-w-100", scrollBody && "max-sm:overflow-y-hidden")}>
                <Dialog className={scrollBody ? "flex flex-col overflow-y-hidden" : undefined}>
                    <CloseButton size="sm" label="Đóng" onPress={onClose} isDisabled={isBusy} className="absolute top-3 right-3 sm:top-4 sm:right-4" />

                    <div className={cx("flex flex-col gap-4 px-4 pt-5 sm:px-6 sm:pt-6", scrollBody && "shrink-0")}>
                        <div className="relative w-max">
                            <FeaturedIcon icon={icon} color={iconColor} theme="modern" size="md" />
                        </div>
                        <div className="z-10 flex flex-col gap-0.5">
                            <AriaHeading slot="title" className="pr-8 text-lg font-semibold text-primary">
                                {title}
                            </AriaHeading>
                            {description && <p className="text-sm text-tertiary">{description}</p>}
                        </div>
                    </div>

                    {onSubmit ? (
                        <form
                            className={scrollBody ? "flex min-h-0 flex-col" : undefined}
                            noValidate
                            onSubmit={(e: FormEvent) => {
                                e.preventDefault();
                                onSubmit();
                            }}
                        >
                            {body}
                        </form>
                    ) : (
                        body
                    )}
                </Dialog>
            </Modal>
        </ModalOverlay>
    );
};
