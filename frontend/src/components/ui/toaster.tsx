import type { CSSProperties, FC } from "react";
import { AlertCircle, AlertTriangle, CheckCircle, InfoCircle } from "@untitledui/icons";
import {
    Button as AriaButton,
    UNSTABLE_Toast as AriaToast,
    UNSTABLE_ToastContent as AriaToastContent,
    UNSTABLE_ToastRegion as AriaToastRegion,
    Text,
} from "react-aria-components";
import { LoadingIndicator } from "@/components/untitledui/application/loading-indicator/loading-indicator";
import { CloseButton } from "@/components/untitledui/base/buttons/close-button";
import { FeaturedIcon } from "@/components/untitledui/foundations/featured-icon/featured-icon";
import { type ToastContent, type ToastType, toastQueue } from "@/core/toast";
import "./toaster.css";

const ICONS: Record<Exclude<ToastType, "loading">, { icon: FC<{ className?: string }>; color: "success" | "brand" | "warning" | "error" }> = {
    success: { icon: CheckCircle, color: "success" },
    info: { icon: InfoCircle, color: "brand" },
    warning: { icon: AlertTriangle, color: "warning" },
    error: { icon: AlertCircle, color: "error" },
};

const ToastIcon = ({ type }: { type: ToastType }) => {
    if (type === "loading") {
        return (
            <div className="flex size-5 shrink-0 items-center justify-center">
                <LoadingIndicator type="line-simple" size="sm" />
            </div>
        );
    }
    const { icon, color } = ICONS[type];
    return <FeaturedIcon icon={icon} color={color} theme="outline" size="md" className="shrink-0" />;
};

/**
 * Vùng hiển thị toast (đặt một lần ở gốc app). Dựng trên Toast của React Aria,
 * giao diện theo thẻ notification của UntitledUI: icon outline có màu, tiêu đề, mô tả, nút đóng.
 */
export const Toaster = () => (
    <AriaToastRegion
        queue={toastQueue}
        aria-label="Thông báo"
        className="fixed inset-x-4 bottom-4 z-60 flex flex-col-reverse items-center gap-3 outline-hidden sm:inset-x-auto sm:right-6 sm:bottom-6 sm:items-end"
    >
        {({ toast }) => {
            const { title, description, type = "info", action } = toast.content as ToastContent;
            return (
                <AriaToast
                    toast={toast}
                    style={{ viewTransitionName: `toast-${toast.key}`, viewTransitionClass: "app-toast" } as CSSProperties}
                    className="flex w-full items-start gap-4 rounded-xl bg-primary_alt p-4 shadow-lg ring-1 ring-secondary_alt outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2 sm:w-100"
                >
                    <div className="pt-0.5 pl-0.5">
                        <ToastIcon type={type} />
                    </div>

                    <AriaToastContent className="flex min-w-0 flex-1 flex-col gap-1 pt-0.5">
                        <Text slot="title" className="text-sm font-semibold text-primary">
                            {title}
                        </Text>
                        {description && (
                            <Text slot="description" className="text-sm text-tertiary">
                                {description}
                            </Text>
                        )}
                        {action && (
                            <div className="mt-2 flex gap-3">
                                <AriaButton
                                    onPress={() => {
                                        action.onPress();
                                        toastQueue.close(toast.key);
                                    }}
                                    className="cursor-pointer text-sm font-semibold text-brand-secondary outline-focus-ring hover:text-brand-secondary_hover focus-visible:outline-2 focus-visible:outline-offset-2"
                                >
                                    {action.label}
                                </AriaButton>
                            </div>
                        )}
                    </AriaToastContent>

                    <CloseButton slot="close" size="xs" label="Đóng thông báo" className="-mt-1 -mr-1" />
                </AriaToast>
            );
        }}
    </AriaToastRegion>
);
