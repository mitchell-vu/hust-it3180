import type { CSSProperties } from "react";
import { useLocation } from "react-router-dom";
import { MobileNavigationHeader } from "@/components/untitledui/application/app-navigation/base-components/mobile-header";
import { NavItemBase } from "@/components/untitledui/application/app-navigation/base-components/nav-item";
import { useAuthSession } from "@/features/auth";
import { getVisibleNavGroups } from "../navigation";
import { BrandLogo } from "./brand-logo";
import { SidebarAccount } from "./sidebar-account";
import { ThemeSwitcher } from "./theme-switcher";

const SIDEBAR_WIDTH = 276;

/**
 * Sidebar của app, ghép từ các mảnh của UntitledUI (NavItemBase, MobileNavigationHeader):
 * menu chia nhóm có tiêu đề và lọc theo quyền, chân sidebar là nút đổi giao diện
 * + thẻ tài khoản của người đang đăng nhập.
 */
export const AppSidebar = () => {
    const { can } = useAuthSession();
    const { pathname } = useLocation();
    const groups = getVisibleNavGroups(can);

    const content = (
        <aside
            style={{ "--width": `${SIDEBAR_WIDTH}px` } as CSSProperties}
            className="flex h-full w-full max-w-full flex-col justify-between overflow-auto bg-primary pt-4 shadow-xs ring-secondary ring-inset lg:w-(--width) lg:rounded-xl lg:pt-5 lg:ring-1"
        >
            <div className="px-4 lg:px-5">
                <BrandLogo />
            </div>

            <nav aria-label="Điều hướng chính" className="mt-6">
                <ul>
                    {groups.map((group, index) => (
                        <li key={group.label ?? index}>
                            {group.label && (
                                <div className="px-5 pb-1">
                                    <p className="text-xs font-bold text-quaternary uppercase">{group.label}</p>
                                </div>
                            )}
                            <ul className="px-4 pb-5">
                                {group.items.map((item) => (
                                    <li key={item.href} className="py-px">
                                        <NavItemBase icon={item.icon} href={item.href} type="link" current={pathname === item.href}>
                                            {item.label}
                                        </NavItemBase>
                                    </li>
                                ))}
                            </ul>
                        </li>
                    ))}
                </ul>
            </nav>

            <div className="mt-auto flex flex-col gap-4 border-t border-secondary px-4 py-4">
                <ThemeSwitcher />
                <SidebarAccount />
            </div>
        </aside>
    );

    return (
        <>
            {/* Mobile: header + menu trượt */}
            <MobileNavigationHeader logo={<BrandLogo compact />}>{content}</MobileNavigationHeader>

            {/* Desktop: sidebar cố định bên trái */}
            <div className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:py-1 lg:pl-1">{content}</div>

            {/* Giữ chỗ vì sidebar thật dùng `position: fixed` */}
            <div style={{ paddingLeft: SIDEBAR_WIDTH + 4 }} className="invisible hidden lg:sticky lg:top-0 lg:bottom-0 lg:left-0 lg:block" />
        </>
    );
};
