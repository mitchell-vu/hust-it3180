import type { ComponentProps, ReactNode } from "react";
import { EmptyState } from "@/components/untitledui/application/empty-state/empty-state";
import { BackgroundPattern } from "@/components/untitledui/shared-assets/background-patterns";

interface TableEmptyStateProps {
    title: string;
    icon: ComponentProps<typeof EmptyState.FeaturedIcon>["icon"];
    description?: string;
    actions?: ReactNode;
}

export const TableEmptyState = ({ title, icon, description, actions }: TableEmptyStateProps) => (
    <EmptyState size="sm" className="px-4 py-10">
        <EmptyState.Header pattern="none">
            <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 mask-[linear-gradient(to_bottom,black_50%,transparent_80%)]"
            >
                <BackgroundPattern pattern="circle" size="sm" />
            </div>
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
