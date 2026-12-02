import { useEffect, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { SortDescriptor } from "react-aria-components";
import { getErrorMessage } from "@/core/errors";
import { toast } from "@/core/toast";
import { useServerPagination } from "@/core/use-pagination";
import { ROLE_LABELS, useAuthSession } from "@/features/auth";
import { EMPTY_FILTER, type UserAccount, type UserFilter, type UserListQuery, UserNotFoundError, type UserSortField } from "../models/user.model";
import { userRepository } from "../user-management.container";
import { userKeys } from "../user-management.queries";

/** Hộp thoại đang mở trên màn quản trị tài khoản. */
export type UserDialog = { type: "create" } | { type: "role"; user: UserAccount } | { type: "lock" | "unlock" | "delete"; user: UserAccount } | null;

const SEARCH_DEBOUNCE_MS = 300;

const SORT_FIELDS = new Set<string>(["createdAt", "name"] satisfies UserSortField[]);

export const useUserManagementViewModel = () => {
    const { user: currentUser } = useAuthSession();

    const [filter, setFilter] = useState<UserFilter>(EMPTY_FILTER);
    // Ô tìm kiếm được debounce để không gọi API theo từng phím; đổi vai trò / trạng thái thì lọc ngay.
    const [queryFilter, setQueryFilter] = useState<UserFilter>(EMPTY_FILTER);
    useEffect(() => {
        const timer = setTimeout(() => setQueryFilter(filter), filter.search !== queryFilter.search ? SEARCH_DEBOUNCE_MS : 0);
        return () => clearTimeout(timer);
    }, [filter, queryFilter.search]);

    const [sortDescriptor, setSortDescriptor] = useState<SortDescriptor>({ column: "createdAt", direction: "descending" });
    const paging = useServerPagination();

    // Lọc, sắp xếp và phân trang ở backend: mỗi lần chỉ tải đúng trang đang xem.
    const listQuery: UserListQuery = {
        ...queryFilter,
        sortBy: SORT_FIELDS.has(String(sortDescriptor.column)) ? (sortDescriptor.column as UserSortField) : "createdAt",
        sortOrder: sortDescriptor.direction === "ascending" ? "asc" : "desc",
        page: paging.page,
        pageSize: paging.pageSize,
    };
    const queryClient = useQueryClient();
    const usersQuery = useQuery({
        queryKey: userKeys.list(listQuery),
        queryFn: () => userRepository.list(listQuery),
        // Giữ danh sách cũ trong lúc tải trang / kết quả lọc mới, tránh bảng nhấp nháy.
        placeholderData: keepPreviousData,
    });
    const users = usersQuery.data?.items ?? [];
    const pagination = paging.toPagination(usersQuery.data);
    const reload = () => queryClient.invalidateQueries({ queryKey: userKeys.all });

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

    // Đổi điều kiện lọc thì quay về trang 1.
    const changeFilter = (patch: Partial<UserFilter>) => {
        setFilter((f) => ({ ...f, ...patch }));
        paging.reset();
    };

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
        users,
        total: usersQuery.data?.total ?? 0,
        pagination,
        isLoading: usersQuery.isPending || (usersQuery.isFetching && usersQuery.isPlaceholderData),
        loadError: usersQuery.isError ? getErrorMessage(usersQuery.error) : undefined,
        filter,
        hasActiveFilter: filter.search !== "" || filter.role !== "all" || filter.status !== "all",
        sortDescriptor,
        dialog,
        isDialogOpen,
        dialogKey,
        isActing,

        setSearch: (search: string) => changeFilter({ search }),
        setRoleFilter: (role: UserFilter["role"]) => changeFilter({ role }),
        setStatusFilter: (status: UserFilter["status"]) => changeFilter({ status }),
        clearFilter: () => changeFilter(EMPTY_FILTER),
        setSortDescriptor: (next: SortDescriptor) => {
            setSortDescriptor(next);
            paging.reset();
        },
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
