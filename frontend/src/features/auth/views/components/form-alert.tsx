import type { ReactNode } from "react";
import { cx } from "@/utils/cx";

/** Hộp thông báo trong form: `error` cho lỗi chung, `success` cho thông báo thành công. */
export const FormAlert = ({ type, children }: { type: "error" | "success"; children: ReactNode }) => (
    <p
        role={type === "error" ? "alert" : "status"}
        className={cx(
            "rounded-lg px-3.5 py-2.5 text-sm font-medium",
            type === "error" ? "bg-error-primary text-error-primary" : "bg-success-primary text-success-primary",
        )}
    >
        {children}
    </p>
);
