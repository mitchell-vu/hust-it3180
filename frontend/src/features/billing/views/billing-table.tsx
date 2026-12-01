import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton/skeleton";
import { Table } from "@/components/untitledui/application/table/table";

interface BillingTableProps {
    title: string;
    columns: string[];
    loading?: boolean;
    empty: string;
    rows: { id: string; cells: ReactNode[]; onAction?: () => void }[];
}

export const BillingTable = ({ title, columns, loading, empty, rows }: BillingTableProps) => (
    <Table aria-label={title}>
        <Table.Header>
            {columns.map((label, index) => (
                <Table.Head key={index} id={`column-${index}`} label={label} isRowHeader={index === 0} aria-label={label || "Thao tác"} />
            ))}
        </Table.Header>
        {loading ? (
            <Table.Body>
                {Array.from({ length: 5 }, (_, row) => (
                    <Table.Row key={row} id={`loading-${row}`}>
                        {columns.map((_, index) => (
                            <Table.Cell key={index}>
                                <Skeleton className="h-3.5 w-20 max-w-full" />
                            </Table.Cell>
                        ))}
                    </Table.Row>
                ))}
            </Table.Body>
        ) : (
            <Table.Body items={rows} renderEmptyState={() => <p className="px-6 py-10 text-center text-sm text-tertiary">{empty}</p>}>
                {(row) => (
                    <Table.Row id={row.id} onAction={row.onAction} className={row.onAction ? "cursor-pointer" : undefined}>
                        {row.cells.map((cell, index) => (
                            <Table.Cell key={index}>{cell}</Table.Cell>
                        ))}
                    </Table.Row>
                )}
            </Table.Body>
        )}
    </Table>
);
