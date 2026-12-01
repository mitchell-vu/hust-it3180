import type { FC } from "react";
import { BarChartSquare02, Building07, CoinsHand, HomeLine, LayoutGrid01, Passport, ReceiptCheck, Users01, UsersPlus } from "@untitledui/icons";
import type { Permission } from "@/features/auth";
import { COLLECTIONS_PATH, FEES_PATH } from "@/features/billing";
import { APARTMENTS_PATH, HOUSEHOLDS_PATH, RESIDENCY_PATH, RESIDENTS_PATH } from "@/features/resident-management";
import { USER_MANAGEMENT_PATH } from "@/features/user-management";

export interface AppNavItem {
    label: string;
    href: string;
    icon: FC<{ className?: string }>;
    /** Quyền cần có để thấy mục này. Không khai báo = ai đăng nhập cũng thấy. */
    permission?: Permission;
    /** Mô tả ngắn, dùng cho trang "đang phát triển" của mục chưa làm. */
    description: string;
}

export interface AppNavGroup {
    /** Tiêu đề nhóm; bỏ trống cho nhóm đầu tiên. */
    label?: string;
    items: AppNavItem[];
}

/**
 * Menu phiên bản 1.0 theo đề bài:
 *  - Quản lý dân cư: căn hộ, hộ khẩu, nhân khẩu, tạm trú / tạm vắng.
 *  - Thu phí: khoản thu (phí dịch vụ, quản lý, đóng góp), thu phí của hộ gia đình.
 *  - Thống kê các khoản thu.
 *  - Quản trị tài khoản thành viên BQT (Admin).
 * Tra cứu / tìm kiếm nằm ngay trong từng màn danh sách.
 */
export const NAV_GROUPS: AppNavGroup[] = [
    {
        items: [{ label: "Tổng quan", href: "/", icon: LayoutGrid01, description: "Số liệu tổng hợp về dân cư và tình hình thu phí." }],
    },
    {
        label: "Dân cư",
        items: [
            {
                label: "Căn hộ",
                href: APARTMENTS_PATH,
                icon: Building07,
                permission: "residents.manage",
                description: "Danh sách căn hộ, tầng, diện tích và chủ sở hữu.",
            },
            {
                label: "Hộ khẩu",
                href: HOUSEHOLDS_PATH,
                icon: HomeLine,
                permission: "residents.manage",
                description: "Thông tin hộ gia đình, chủ hộ và lịch sử thay đổi.",
            },
            {
                label: "Nhân khẩu",
                href: RESIDENTS_PATH,
                icon: Users01,
                permission: "residents.manage",
                description: "Thông tin người dân và biến đổi nhân khẩu.",
            },
            {
                label: "Tạm trú / Tạm vắng",
                href: RESIDENCY_PATH,
                icon: Passport,
                permission: "residents.manage",
                description: "Đăng ký và tra cứu tạm trú, tạm vắng.",
            },
        ],
    },
    {
        label: "Thu phí",
        items: [
            {
                label: "Khoản thu",
                href: FEES_PATH,
                icon: ReceiptCheck,
                permission: "fees.manage",
                description: "Phí dịch vụ, phí quản lý và các khoản đóng góp tự nguyện.",
            },
            {
                label: "Thu phí",
                href: COLLECTIONS_PATH,
                icon: CoinsHand,
                permission: "fees.manage",
                description: "Ghi nhận các hộ gia đình nộp tiền theo từng đợt thu.",
            },
            {
                label: "Thống kê",
                href: "/reports",
                icon: BarChartSquare02,
                permission: "reports.view",
                description: "Thống kê số tiền đã thu, hộ đã nộp / chưa nộp theo từng khoản thu.",
            },
        ],
    },
    {
        label: "Hệ thống",
        items: [
            {
                label: "Quản trị tài khoản",
                href: USER_MANAGEMENT_PATH,
                icon: UsersPlus,
                permission: "accounts.manage",
                description: "Tạo, phân quyền, khoá và xoá tài khoản thành viên BQT.",
            },
        ],
    },
];

/** Các mục chưa làm (hiện trang "đang phát triển"). */
export const PLACEHOLDER_ITEMS = NAV_GROUPS.flatMap((g) => g.items).filter(
    (item) => !["/", USER_MANAGEMENT_PATH, APARTMENTS_PATH, HOUSEHOLDS_PATH, RESIDENTS_PATH, RESIDENCY_PATH, FEES_PATH, COLLECTIONS_PATH].includes(item.href),
);

/** Lọc menu theo quyền, bỏ các nhóm không còn mục nào. */
export const getVisibleNavGroups = (can: (permission: Permission) => boolean) =>
    NAV_GROUPS.map((group) => ({ ...group, items: group.items.filter((item) => !item.permission || can(item.permission)) })).filter(
        (group) => group.items.length > 0,
    );
