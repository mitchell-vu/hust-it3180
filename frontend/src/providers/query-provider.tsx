import type { PropsWithChildren } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { queryClient } from "@/core/query/query-client";

/** Devtools chỉ hiện khi chạy `npm run dev` (bản build production tự bỏ). */
export const QueryProvider = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={queryClient}>
        {children}
        <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-right" />
    </QueryClientProvider>
);
