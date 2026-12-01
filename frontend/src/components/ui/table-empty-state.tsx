import type { ComponentProps, ReactNode } from "react";
import { EmptyState } from "@/components/untitledui/application/empty-state/empty-state";

interface TableEmptyStateProps {
    title: string;
    icon: ComponentProps<typeof EmptyState.FeaturedIcon>["icon"];
    description?: string;
    actions?: ReactNode;
}

export const TableEmptyState = ({ title, icon, description, actions }: TableEmptyStateProps) => (
    <EmptyState size="sm" className="overflow-hidden px-4 py-10">
        <EmptyState.Header patternSize="sm">
            <EmptyState.FeaturedIcon icon={icon} size="md" color="gray" theme="modern" />
        </EmptyState.Header>
        <EmptyState.Content role="presentation" className={actions ? undefined : "mb-0"}>
            <EmptyState.Title role="heading" aria-level={3}>
                {title}
            </EmptyState.Title>
            {description && <EmptyState.Description>{description}</EmptyState.Description>}
        </EmptyState.Content>
        {actions && <EmptyState.Footer>{actions}</EmptyState.Footer>}
    </EmptyState>
);
