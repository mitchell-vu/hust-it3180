import { flushSync } from "react-dom";
import { UNSTABLE_ToastQueue as ToastQueue } from "react-aria-components";

/**
 * Thông báo dạng toast, API theo shadcn/ui: `toast.add({ title, description, type })`.
 * Hàng đợi là code thuần (không JSX) nên ViewModel gọi được; phần hiển thị nằm ở `components/ui/toaster.tsx`.
 */

export type ToastType = "success" | "info" | "warning" | "error" | "loading";

export interface ToastContent {
    title: string;
    description?: string;
    /** Quyết định icon và màu. Mặc định `info`. */
    type?: ToastType;
    /** Nút hành động trong toast, ví dụ "Hoàn tác". */
    action?: { label: string; onPress: () => void };
}

export interface ToastAddOptions extends ToastContent {
    /** Thời gian tự ẩn (ms). `0` = không tự ẩn. Mặc định 5 giây; `loading` không tự ẩn. */
    timeout?: number;
    onClose?: () => void;
}

const DEFAULT_TIMEOUT_MS = 5000;

/** Chạy cập nhật trong View Transition (nếu trình duyệt hỗ trợ) để toast có animation vào / ra. */
const withViewTransition = (update: () => void) => {
    if (typeof document !== "undefined" && "startViewTransition" in document) {
        document.startViewTransition(() => flushSync(update));
    } else {
        update();
    }
};

export const toastQueue = new ToastQueue<ToastContent>({ maxVisibleToasts: 4, wrapUpdate: withViewTransition });

export const toast = {
    /** Hiện toast, trả về id để đóng hoặc cập nhật sau. */
    add({ timeout, onClose, ...content }: ToastAddOptions): string {
        const type = content.type ?? "info";
        const resolvedTimeout = timeout ?? (type === "loading" ? 0 : DEFAULT_TIMEOUT_MS);
        return toastQueue.add({ ...content, type }, { timeout: resolvedTimeout || undefined, onClose });
    },

    close(id: string) {
        toastQueue.close(id);
    },

    /** Hiện toast "loading" trong lúc chờ, rồi đổi sang success / error khi promise xong. */
    async promise<T>(
        promise: Promise<T>,
        messages: { loading: string; success: string | ((value: T) => string); error: string | ((error: unknown) => string) },
    ) {
        const id = toast.add({ title: messages.loading, type: "loading" });
        try {
            const value = await promise;
            toast.close(id);
            toast.add({ title: typeof messages.success === "function" ? messages.success(value) : messages.success, type: "success" });
            return value;
        } catch (error) {
            toast.close(id);
            toast.add({ title: typeof messages.error === "function" ? messages.error(error) : messages.error, type: "error" });
            throw error;
        }
    },
};
