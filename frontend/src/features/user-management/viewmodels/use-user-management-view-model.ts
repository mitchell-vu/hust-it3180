import { useEffect, useMemo, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SortDescriptor } from "react-aria-components";
import { getErrorMessage } from "@/core/errors";
import { toast } from "@/core/toast";
import { usePagination } from "@/core/use-pagination";
import { ROLE_LABELS, useAuthSession } from "@/features/auth";
import { EMPTY_FILTER, type UserAccount, type UserFilter, UserNotFoundError } from "../models/user.model";
import { userRepository } from "../user-management.container";
import { userKeys } from "../user-management.queries";

/** Hộp thoại đang mở trên màn quản trị tài khoản. */
export type UserDialog = { type: "create" } | { type: "role"; user: UserAccount } | { type: "lock" | "unlock" | "delete"; user: UserAccount } | null;

const SEARCH_DEBOUNCE_MS = 300;

const collator = new Intl.Collator("vi");

/** Sắp xếp theo tên riêng (từ cuối) như cách gọi tên người Việt, rồi tới họ. */
const byVietnameseName = (a: string, b: string) => {
    const given = (name: string) => name.trim().split(/\s+/).pop() ?? "";
    return collator.compare(given(a), given(b)) || collator.compare(a, b);
};

export const useUserManagementViewModel = () => {
    const { user: currentUser } = useAuthSession();

    const [filter, setFilter] = useState<UserFilter>(EMPTY_FILTER);
    // Ô tìm kiếm được debounce để không gọi API theo từng phím; đổi vai trò / trạng thái thì lọc ngay.
    const [queryFilter, setQueryFilter] = useState<UserFilter>(EMPTY_FILTER);
    useEffect(() => {
        const timer = setTimeout(() => setQueryFilter(filter), filter.search !== queryFilter.search ? SEARCH_DEBOUNCE_MS : 0);
        return () => clearTimeout(timer);
    }, [filter, queryFilter.search]);

    const queryClient = useQueryClient();
    const usersQuery = useQuery({
        queryKey: userKeys.list(queryFilter),
        queryFn: () => userRepository.list(queryFilter),
        // Giữ danh sách cũ trong lúc tải kết quả lọc mới, tránh bảng nhấp nháy.
        placeholderData: keepPreviousData,
    });
    const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);
    const reload = () => queryClient.invalidateQueries({ queryKey: userKeys.all });
    const [sortDescriptor, setSortDescriptor] = useState<SortDescriptor>({ column: "createdAt", direction: "descending" });

    const [dialog, setDialog] = useState<UserDialog>(null);
    // Tách "đang mở" khỏi dữ liệu hộp thoại: khi đóng vẫn giữ `dialog` để modal kịp chạy animation đóng.
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    // Đổi mỗi lần mở để form bên trong modal được tạo mới (reset state).
    const [dialogKey, setDialogKey] = useState(0);
    const actionMutation = useMutation({
        mutationFn: async ({ type, user }: { type: "lock" | "unlock" | "delete"; user: UserAccount }) => {
            if (type === "delete") await userRepository.remove(user.id);
            else await userRepository.updateStatus(user.id, type === "lock" ? "locked" : "active");
        },
        // Tài khoản đã bị người khác xoá: tải lại danh sách để nó biến mất.
        onError: (error) => error instanceof UserNotFoundError && reload(),
    });
    const isActing = actionMutation.isPending;

    const sortedUsers = useMemo(() => {
        const direction = sortDescriptor.direction === "descending" ? -1 : 1;
        return [...users].sort((a, b) => {
            const result =
                sortDescriptor.column === "name"
                    ? byVietnameseName(a.name, b.name)
                    : sortDescriptor.column === "createdAt"
                      ? a.createdAt.localeCompare(b.createdAt)
                      : 0;
            return result * direction;
        });
    }, [users, sortDescriptor]);
    const page = usePagination(sortedUsers);

    const openDialog = (next: UserDialog) => {
        setDialog(next);
        setIsDialogOpen(true);
        setDialogKey((k) => k + 1);
    };

    const closeDialog = () => {
        if (!isActing) setIsDialogOpen(false);
    };

    /** Gọi sau mỗi thay đổi thành công: đóng hộp thoại, hiện toast, tải lại danh sách. */
    const finish = (title: string, description?: string) => {
        setIsDialogOpen(false);
        toast.add({ type: "success", title, description });
        void reload();
    };

    /** Xác nhận khoá / mở khoá / xoá cho hộp thoại đang mở. */
    const confirmAction = async () => {
        if (!dialog || (dialog.type !== "lock" && dialog.type !== "unlock" && dialog.type !== "delete")) return;
        const { type, user } = dialog;

        try {
            await actionMutation.mutateAsync({ type, user });
            if (type === "delete") finish("Đã xoá tài khoản", `Tài khoản của ${user.name} đã bị xoá.`);
            else finish(type === "lock" ? "Đã khoá tài khoản" : "Đã mở khoá tài khoản", user.name);
        } catch (error) {
            toast.add({ type: "error", title: "Không thực hiện được", description: getErrorMessage(error) });
        }
    };

    return {
        currentUserId: currentUser?.id,
        users: sortedUsers,
        pageUsers: page.items,
        pagination: page.pagination,
        isLoading: usersQuery.isPending || (usersQuery.isFetching && usersQuery.isPlaceholderData),
        loadError: usersQuery.isError ? getErrorMessage(usersQuery.error) : undefined,
        filter,
        hasActiveFilter: filter.search !== "" || filter.role !== "all" || filter.status !== "all",
        sortDescriptor,
        dialog,
        isDialogOpen,
        dialogKey,
        isActing,

        setSearch: (search: string) => setFilter((f) => ({ ...f, search })),
        setRoleFilter: (role: UserFilter["role"]) => setFilter((f) => ({ ...f, role })),
        setStatusFilter: (status: UserFilter["status"]) => setFilter((f) => ({ ...f, status })),
        clearFilter: () => setFilter(EMPTY_FILTER),
        setSortDescriptor,
        retry: () => void usersQuery.refetch(),

        openCreate: () => openDialog({ type: "create" }),
        openRole: (user: UserAccount) => openDialog({ type: "role", user }),
        openToggleLock: (user: UserAccount) => openDialog({ type: user.status === "active" ? "lock" : "unlock", user }),
        openDelete: (user: UserAccount) => openDialog({ type: "delete", user }),
        closeDialog,
        confirmAction,

        onCreated: (user: UserAccount) => finish("Đã tạo tài khoản", `Hãy gửi email và mật khẩu tạm cho ${user.name}.`),
        onRoleChanged: (user: UserAccount) => finish("Đã cập nhật vai trò", `${user.name} — ${ROLE_LABELS[user.role]}`),
    };
};

export type UserManagementViewModel = ReturnType<typeof useUserManagementViewModel>;
