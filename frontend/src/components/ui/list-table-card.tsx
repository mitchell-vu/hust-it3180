import type { ComponentProps } from "react";
import { PaginationCardMinimal } from "@/components/untitledui/application/pagination/pagination";
import { TableCard } from "@/components/untitledui/application/table/table";

export const ListTableCard = ({ children, ...props }: Omit<ComponentProps<typeof TableCard.Root>, "className">) => (
    <TableCard.Root {...props} className="flex flex-col [&>div:has(>table>tbody[data-empty])]:flex [&>div:has(>table>tbody[data-empty])]:grow">
        {children}
        <PaginationCardMinimal page={1} total={1} />
    </TableCard.Root>
);
