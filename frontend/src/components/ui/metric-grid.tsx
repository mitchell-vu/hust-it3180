import type { ComponentProps } from "react";
import { TableCard } from "@/components/untitledui/application/table/table";
import { FeaturedIcon } from "@/components/untitledui/foundations/featured-icon/featured-icon";

interface Metric {
    label: string;
    value: string | number;
    icon: NonNullable<ComponentProps<typeof FeaturedIcon>["icon"]>;
}

export const MetricGrid = ({ metrics }: { metrics: Metric[] }) => (
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ label, value, icon }) => (
            <TableCard.Root key={label} className="ring-inset">
                <div className="flex flex-col gap-4 px-4 py-5 md:gap-5 md:px-5">
                    <FeaturedIcon icon={icon} size="lg" color="gray" theme="modern" />
                    <div className="flex flex-col gap-2">
                        <dt className="text-sm font-semibold text-tertiary">{label}</dt>
                        <dd className="text-display-sm font-semibold break-words text-primary tabular-nums">{value}</dd>
                    </div>
                </div>
            </TableCard.Root>
        ))}
    </dl>
);
