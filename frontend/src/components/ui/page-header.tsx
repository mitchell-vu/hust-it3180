import type { ReactNode } from "react";

interface PageHeaderProps {
    title: string;
    description?: ReactNode;
    /** Nút hành động bên phải (ví dụ "Tạo tài khoản"). */
    actions?: ReactNode;
}

/** Tiêu đề trang dùng chung cho các màn hình trong app. */
export const PageHeader = ({ title, description, actions }: PageHeaderProps) => (
    <header className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
            <h1 className="text-display-xs font-semibold text-primary">{title}</h1>
            {description && <p className="text-md text-tertiary">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 gap-3">{actions}</div>}
    </header>
);

/** Khung nội dung trang: canh lề và khoảng cách giống nhau ở mọi màn hình. */
export const PageContainer = ({ children }: { children: ReactNode }) => <div className="flex flex-col gap-8 px-4 lg:px-8">{children}</div>;
