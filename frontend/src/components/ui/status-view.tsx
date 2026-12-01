import type { FC, ReactNode } from "react";
import { EmptyState } from "@/components/untitledui/application/empty-state/empty-state";

interface StatusViewProps {
    icon: FC<{ className?: string }>;
    title: string;
    description: ReactNode;
    /** Nút hành động bên dưới (tuỳ chọn). */
    actions?: ReactNode;
}

/** Màn trạng thái căn giữa trang (chưa có dữ liệu, không đủ quyền, đang phát triển…), dựng từ EmptyState của UntitledUI. */
export const StatusView = ({ icon, title, description, actions }: StatusViewProps) => (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
        <EmptyState size="md">
            <EmptyState.Header pattern="grid">
                <EmptyState.FeaturedIcon icon={icon} color="gray" theme="modern" />
            </EmptyState.Header>
            <EmptyState.Content>
                <EmptyState.Title>{title}</EmptyState.Title>
                <EmptyState.Description>{description}</EmptyState.Description>
            </EmptyState.Content>
            {actions && <EmptyState.Footer>{actions}</EmptyState.Footer>}
        </EmptyState>
    </div>
);
