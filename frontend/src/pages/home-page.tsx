import { useAuthSession } from "@/features/auth";

export const HomePage = () => {
    const { user } = useAuthSession();

    return (
        <div className="flex flex-col gap-5 px-4 lg:px-8">
            <h1 className="text-display-xs font-semibold text-primary">Xin chào, {user?.name}</h1>
            <p className="text-md text-tertiary">Đăng nhập với vai trò: {user?.role === "admin" ? "Quản trị viên" : "Nhân viên"}</p>
        </div>
    );
};
