import type { ReactNode } from "react";

interface FormSectionProps {
    title: string;
    description?: ReactNode;
    children: ReactNode;
}

/** Một hàng trong trang cài đặt: nhãn + mô tả bên trái, ô nhập bên phải (xếp dọc trên mobile). */
export const FormSection = ({ title, description, children }: FormSectionProps) => (
    <div className="grid grid-cols-1 gap-x-8 gap-y-4 border-b border-secondary py-5 last:border-b-0 lg:grid-cols-[minmax(200px,280px)_minmax(0,512px)]">
        <div className="flex flex-col">
            <p className="text-sm font-semibold text-secondary">{title}</p>
            {description && <p className="text-sm text-tertiary">{description}</p>}
        </div>
        <div className="flex flex-col gap-4">{children}</div>
    </div>
);
