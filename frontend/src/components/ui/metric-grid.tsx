import { TableCard } from "@/components/untitledui/application/table/table";

interface Metric {
    label: string;
    value: string | number;
}

export const MetricGrid = ({ metrics }: { metrics: Metric[] }) => (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map(({ label, value }) => (
            <TableCard.Root key={label} className="p-4">
                <dt className="text-sm text-tertiary">{label}</dt>
                <dd className="mt-1 text-lg font-semibold text-primary">{value}</dd>
            </TableCard.Root>
        ))}
    </dl>
);
