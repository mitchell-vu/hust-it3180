import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { SidebarNavigationSectionDividers } from "@/components/application/app-navigation/sidebar-navigation/sidebar-section-dividers";
import { LOGIN_PATH, useAuthSession } from "@/features/auth";
import { navItems } from "./sidebar";

export const AppLayout = () => {
    const { user, logout } = useAuthSession();
    const navigate = useNavigate();
    const { pathname } = useLocation();

    const handleSignOut = () => {
        logout();
        navigate(LOGIN_PATH, { replace: true });
    };

    const account = user ? { id: user.id, name: user.name, email: user.email, avatar: "", status: "online" as const } : undefined;

    return (
        <div className="flex flex-col bg-primary lg:flex-row">
            {/* Renders the mobile header drawer, the fixed desktop sidebar and its width placeholder. */}
            <SidebarNavigationSectionDividers activeUrl={pathname} items={navItems} account={account} onSignOut={handleSignOut} />

            <main className="min-h-screen min-w-0 flex-1 bg-primary pt-8 pb-12">
                <Outlet />
            </main>
        </div>
    );
};
