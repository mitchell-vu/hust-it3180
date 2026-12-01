import { Outlet } from "react-router-dom";
import { AppSidebar } from "./components/app-sidebar";

/** Khung chung cho các trang sau khi đăng nhập: sidebar + nội dung. */
export const AppLayout = () => (
    <div className="flex flex-col bg-primary lg:flex-row">
        <AppSidebar />

        <main className="min-h-screen min-w-0 flex-1 bg-primary pt-8 pb-12">
            <Outlet />
        </main>
    </div>
);
