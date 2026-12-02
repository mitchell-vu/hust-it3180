import type { ComponentProps, ReactNode } from "react";
import { EmptyState } from "@/components/untitledui/application/empty-state/empty-state";
import { BackgroundPattern } from "@/components/untitledui/shared-assets/background-patterns";
import { cx } from "@/utils/cx";

interface TableEmptyStateProps {
    title: string;
    icon: ComponentProps<typeof EmptyState.FeaturedIcon>["icon"];
    description?: string;
    actions?: ReactNode;
}

export const TableEmptyState = ({ title, icon, description, actions }: TableEmptyStateProps) => (
    <EmptyState size="sm" className="h-full overflow-hidden px-4 pt-24 pb-16">
        <EmptyState.Header pattern="none" className="mb-6">
            <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 mask-[linear-gradient(to_bottom,black_50%,transparent_80%)] opacity-70"
            >
                <BackgroundPattern pattern="circle" size="sm" />
            </div>
            <EmptyState.FeaturedIcon icon={icon} size="md" color="gray" theme="modern" />
        </EmptyState.Header>

        <EmptyState.Content role="presentation" className={cx(actions ? undefined : "mb-0")}>
            <EmptyState.Title role="heading" aria-level={3}>
                {title}
            </EmptyState.Title>
            {description && <EmptyState.Description>{description}</EmptyState.Description>}
        </EmptyState.Content>
        {actions && <EmptyState.Footer>{actions}</EmptyState.Footer>}
    </EmptyState>
);
