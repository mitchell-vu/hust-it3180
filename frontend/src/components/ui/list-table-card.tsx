import type { ComponentProps } from "react";
import { TableCard } from "@/components/untitledui/application/table/table";

export const ListTableCard = (props: Omit<ComponentProps<typeof TableCard.Root>, "className">) => (
    <TableCard.Root {...props} className="flex min-h-[60dvh] flex-col [&>div:has(>table>tbody[data-empty])]:flex [&>div:has(>table>tbody[data-empty])]:grow" />
);
