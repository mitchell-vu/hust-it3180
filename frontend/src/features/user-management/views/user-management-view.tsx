import { AlertCircle, CheckCircle, DotsVertical, Edit05, Lock01, LockUnlocked01, Plus, SearchLg, Trash01, Users01 } from "@untitledui/icons";
import { ConfirmDialog } from "@/components/ui/modals/confirm-dialog";
import { orEmpty } from "@/components/ui/or-empty";
import { PageContainer, PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import { PaginatedTableCardRoot } from "@/components/ui/table/paginated-table-card-root";
import { EmptyState } from "@/components/untitledui/application/empty-state/empty-state";
import { Table, TableCard } from "@/components/untitledui/application/table/table";
import { Avatar } from "@/components/untitledui/base/avatar/avatar";
import { Button } from "@/components/untitledui/base/buttons/button";
import { ButtonUtility } from "@/components/untitledui/base/buttons/button-utility";
import { Dropdown } from "@/components/untitledui/base/dropdown/dropdown";
import { Input } from "@/components/untitledui/base/input/input";
import { Select } from "@/components/untitledui/base/select/select";
import { ROLE_LABELS, USER_ROLES } from "@/features/auth";
import { formatPhone } from "@/utils/format";
import { formatDate, formatNumber, getInitials } from "@/utils/format";
import { ACCOUNT_STATUSES, type AccountStatus, STATUS_LABELS, type UserAccount } from "../models/user.model";
import { type UserManagementViewModel, useUserManagementViewModel } from "../viewmodels/use-user-management-view-model";
import { CreateUserModal } from "./components/create-user-modal";
import { EditUserModal } from "./components/edit-user-modal";

const ROLE_FILTER_ITEMS = [{ id: "all", label: "Tất cả vai trò" }, ...USER_ROLES.map((role) => ({ id: role, label: ROLE_LABELS[role] }))];
const STATUS_FILTER_ITEMS = [{ id: "all", label: "Tất cả trạng thái" }, ...ACCOUNT_STATUSES.map((status) => ({ id: status, label: STATUS_LABELS[status] }))];

/** Quản trị tài khoản (chỉ Admin): tạo, sửa, phân quyền, đặt lại mật khẩu, khoá / mở khoá, xoá tài khoản thành viên BQT. */
export const UserManagementView = () => {
    const vm = useUserManagementViewModel();

    return (
        <PageContainer>
            <PageHeader
                title="Quản trị tài khoản"
                description="Tạo, sửa thông tin, phân quyền, đặt lại mật khẩu và khoá / xoá tài khoản thành viên Ban quản trị."
                actions={
                    <Button size="md" iconLeading={Plus} onPress={vm.openCreate}>
                        Tạo tài khoản
                    </Button>
                }
            />

            <PaginatedTableCardRoot aria-busy={vm.isLoading} pagination={vm.pagination}>
                <TableCard.Header
                    title="Thành viên Ban quản trị"
                    badge={vm.isLoading ? undefined : `${formatNumber(vm.total)} tài khoản`}
                    contentTrailing={<Filters vm={vm} />}
                    className="md:flex-col xl:flex-row xl:items-center"
                />
                <UsersTable vm={vm} />
            </PaginatedTableCardRoot>

            <Dialogs vm={vm} />
        </PageContainer>
    );
};

/* ---------- Bộ lọc ---------- */

const Filters = ({ vm }: { vm: UserManagementViewModel }) => (
    <div className="flex w-full flex-col gap-3 sm:flex-row xl:w-auto">
        <Input
            aria-label="Tìm tài khoản"
            placeholder="Tìm theo tên, email, SĐT"
            icon={SearchLg}
            size="sm"
            value={vm.filter.search}
            onChange={vm.setSearch}
            className="sm:w-64"
        />
        <Select
            aria-label="Lọc theo vai trò"
            size="sm"
            items={ROLE_FILTER_ITEMS}
            value={vm.filter.role}
            onChange={(key) => vm.setRoleFilter(key as typeof vm.filter.role)}
            className="sm:w-44"
        >
            {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
        </Select>
        <Select
            aria-label="Lọc theo trạng thái"
            size="sm"
            items={STATUS_FILTER_ITEMS}
            value={vm.filter.status}
            onChange={(key) => vm.setStatusFilter(key as typeof vm.filter.status)}
            className="sm:w-44"
        >
            {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
        </Select>
    </div>
);

/* ---------- Bảng ---------- */

const UsersTable = ({ vm }: { vm: UserManagementViewModel }) => {
    if (vm.loadError) {
        return (
            <div className="py-10">
                <EmptyState size="sm">
                    <EmptyState.Header pattern="circle">
                        <EmptyState.FeaturedIcon icon={AlertCircle} color="error" theme="modern" />
                    </EmptyState.Header>
                    <EmptyState.Content>
                        <EmptyState.Title>Không tải được danh sách tài khoản</EmptyState.Title>
                        <EmptyState.Description>{vm.loadError}</EmptyState.Description>
                    </EmptyState.Content>
                    <EmptyState.Footer>
                        <Button color="secondary" size="md" onPress={vm.retry}>
                            Thử lại
                        </Button>
                    </EmptyState.Footer>
                </EmptyState>
            </div>
        );
    }

    if (vm.isLoading && vm.users.length === 0) return <UsersTableSkeleton />;

    return (
        <Table aria-label="Danh sách tài khoản" sortDescriptor={vm.sortDescriptor} onSortChange={vm.setSortDescriptor}>
            <UsersTableHeader />

            <Table.Body items={vm.users} renderEmptyState={() => <EmptyUsers vm={vm} />}>
                {(user) => {
                    return (
                        <Table.Row id={user.id} onAction={() => vm.openEdit(user)} className="cursor-pointer">
                            <Table.Cell>
                                <div className="flex items-center gap-3">
                                    <Avatar size="md" initials={getInitials(user.name)} />
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium whitespace-nowrap text-primary">
                                            {user.name}
                                            {user.id === vm.currentUserId && <span className="ml-1 font-normal text-tertiary">(bạn)</span>}
                                        </p>
                                        <p className="truncate text-sm text-tertiary">{user.email}</p>
                                    </div>
                                </div>
                            </Table.Cell>
                            <Table.Cell>
                                <span className="whitespace-nowrap">{ROLE_LABELS[user.role]}</span>
                            </Table.Cell>
                            <Table.Cell>
                                <AccountStatusBadge status={user.status} />
                            </Table.Cell>
                            <Table.Cell className="whitespace-nowrap max-xl:hidden">{orEmpty(formatPhone(user.phone))}</Table.Cell>
                            <Table.Cell className="whitespace-nowrap max-xl:hidden">{formatDate(user.createdAt)}</Table.Cell>
                            <Table.Cell className="px-4">
                                <RowActions vm={vm} user={user} />
                            </Table.Cell>
                        </Table.Row>
                    );
                }}
            </Table.Body>
        </Table>
    );
};

const UsersTableHeader = () => (
    <Table.Header>
        <Table.Head id="name" label="Thành viên" isRowHeader allowsSorting className="w-full" />
        <Table.Head id="role" label="Vai trò" />
        <Table.Head id="status" label="Trạng thái" />
        <Table.Head id="phone" label="Số điện thoại" className="max-xl:hidden" />
        <Table.Head id="createdAt" label="Ngày tạo" allowsSorting className="max-xl:hidden" />
        <Table.Head id="actions" aria-label="Thao tác" />
    </Table.Header>
);

const SKELETON_ROWS = Array.from({ length: 5 }, (_, i) => ({ id: `skeleton-${i}` }));

/** Bảng giữ chỗ khi đang tải lần đầu: cùng cột với bảng thật, mỗi ô là Skeleton có hình dạng giống dữ liệu. */
const UsersTableSkeleton = () => (
    <Table aria-label="Đang tải danh sách tài khoản" aria-busy>
        <UsersTableHeader />
        <Table.Body items={SKELETON_ROWS}>
            {(row) => (
                <Table.Row id={row.id}>
                    <Table.Cell>
                        <div className="flex items-center gap-3">
                            <Skeleton className="size-10 shrink-0 rounded-full" />
                            <div className="flex flex-col gap-2">
                                <Skeleton className="h-3.5 w-32" />
                                <Skeleton className="h-3 w-44" />
                            </div>
                        </div>
                    </Table.Cell>
                    <Table.Cell>
                        <Skeleton className="h-3.5 w-20" />
                    </Table.Cell>
                    <Table.Cell>
                        <Skeleton className="h-5.5 w-28 rounded-md" />
                    </Table.Cell>
                    <Table.Cell className="max-xl:hidden">
                        <Skeleton className="h-3.5 w-24" />
                    </Table.Cell>
                    <Table.Cell className="max-xl:hidden">
                        <Skeleton className="h-3.5 w-20" />
                    </Table.Cell>
                    <Table.Cell className="px-4">
                        <Skeleton className="size-5" />
                    </Table.Cell>
                </Table.Row>
            )}
        </Table.Body>
    </Table>
);

const AccountStatusBadge = ({ status }: { status: AccountStatus }) =>
    status === "active" ? (
        <StatusBadge label={STATUS_LABELS[status]} color="success" icon={CheckCircle} />
    ) : (
        <StatusBadge label={STATUS_LABELS[status]} color="error" icon={Lock01} />
    );

const RowActions = ({ vm, user }: { vm: UserManagementViewModel; user: UserAccount }) => {
    // Chính mình chỉ sửa được thông tin; không tự khoá / xoá, tránh tự khoá mình khỏi hệ thống.
    const isSelf = user.id === vm.currentUserId;
    const isActive = user.status === "active";

    return (
        <Dropdown.Root>
            <ButtonUtility size="xs" color="tertiary" icon={DotsVertical} tooltip="Thao tác" aria-label={`Thao tác với ${user.name}`} />
            <Dropdown.Popover className="w-min">
                <Dropdown.Menu
                    onAction={(key) => {
                        if (key === "edit") vm.openEdit(user);
                        if (key === "lock") vm.openToggleLock(user);
                        if (key === "delete") vm.openDelete(user);
                    }}
                >
                    <Dropdown.Item id="edit" icon={Edit05}>
                        <span className="pr-4 whitespace-nowrap">Sửa tài khoản</span>
                    </Dropdown.Item>
                    {!isSelf && (
                        <Dropdown.Item id="lock" icon={isActive ? Lock01 : LockUnlocked01}>
                            <span className="pr-4 whitespace-nowrap">{isActive ? "Khoá tài khoản" : "Mở khoá tài khoản"}</span>
                        </Dropdown.Item>
                    )}
                    {!isSelf && <Dropdown.Separator />}
                    {!isSelf && (
                        <Dropdown.Item id="delete" icon={Trash01}>
                            <span className="pr-4 whitespace-nowrap">Xoá tài khoản</span>
                        </Dropdown.Item>
                    )}
                </Dropdown.Menu>
            </Dropdown.Popover>
        </Dropdown.Root>
    );
};

const EmptyUsers = ({ vm }: { vm: UserManagementViewModel }) => (
    <div className="py-10">
        <EmptyState size="sm">
            <EmptyState.Header pattern="circle">
                <EmptyState.FeaturedIcon icon={vm.hasActiveFilter ? SearchLg : Users01} color="gray" theme="modern" />
            </EmptyState.Header>
            <EmptyState.Content>
                <EmptyState.Title>{vm.hasActiveFilter ? "Không tìm thấy tài khoản" : "Chưa có tài khoản nào"}</EmptyState.Title>
                <EmptyState.Description>
                    {vm.hasActiveFilter ? "Thử từ khoá khác hoặc bỏ bớt bộ lọc." : "Tạo tài khoản đầu tiên cho thành viên Ban quản trị."}
                </EmptyState.Description>
            </EmptyState.Content>
            <EmptyState.Footer>
                {vm.hasActiveFilter ? (
                    <Button color="secondary" size="md" onPress={vm.clearFilter}>
                        Xoá bộ lọc
                    </Button>
                ) : (
                    <Button size="md" iconLeading={Plus} onPress={vm.openCreate}>
                        Tạo tài khoản
                    </Button>
                )}
            </EmptyState.Footer>
        </EmptyState>
    </div>
);

/* ---------- Hộp thoại ---------- */

const Dialogs = ({ vm }: { vm: UserManagementViewModel }) => {
    const { dialog, isDialogOpen: isOpen, dialogKey: key } = vm;
    if (!dialog) return null;

    if (dialog.type === "create") return <CreateUserModal key={key} isOpen={isOpen} onClose={vm.closeDialog} onCreated={vm.onCreated} />;
    if (dialog.type === "edit")
        return (
            <EditUserModal
                key={key}
                isOpen={isOpen}
                user={dialog.user}
                isSelf={dialog.user.id === vm.currentUserId}
                onClose={vm.closeDialog}
                onSaved={vm.onSaved}
            />
        );

    const { user } = dialog;
    const name = <span className="font-medium text-secondary">{user.name}</span>;
    const common = { isOpen, onClose: vm.closeDialog, onConfirm: vm.confirmAction, isLoading: vm.isActing };

    if (dialog.type === "lock") {
        return (
            <ConfirmDialog
                key={key}
                {...common}
                tone="warning"
                icon={Lock01}
                title="Khoá tài khoản?"
                description={<>{name} sẽ không đăng nhập được cho tới khi được mở khoá. Dữ liệu của tài khoản vẫn được giữ nguyên.</>}
                confirmLabel="Khoá tài khoản"
            />
        );
    }

    if (dialog.type === "unlock") {
        return (
            <ConfirmDialog
                key={key}
                {...common}
                icon={LockUnlocked01}
                title="Mở khoá tài khoản?"
                description={<>{name} sẽ đăng nhập lại được với mật khẩu hiện tại.</>}
                confirmLabel="Mở khoá"
            />
        );
    }

    return (
        <ConfirmDialog
            key={key}
            {...common}
            tone="destructive"
            icon={Trash01}
            title="Xoá tài khoản?"
            description={<>Tài khoản của {name} sẽ bị xoá vĩnh viễn và không thể khôi phục. Nếu chỉ muốn tạm ngừng, hãy khoá tài khoản thay vì xoá.</>}
            confirmLabel="Xoá vĩnh viễn"
        />
    );
};
