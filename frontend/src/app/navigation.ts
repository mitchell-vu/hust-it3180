import type { FC } from "react";
import { BarChartSquare02, Building07, Car01, CoinsHand, HomeLine, Mail01, Passport, ReceiptCheck, UserCircle, Users01 } from "@untitledui/icons";
import type { Permission } from "@/features/auth";
import { COLLECTIONS_PATH, FEES_PATH, NOTICES_PATH, REPORTS_PATH } from "@/features/billing";
import { APARTMENTS_PATH, HOUSEHOLDS_PATH, RESIDENCY_PATH, RESIDENTS_PATH, VEHICLES_PATH } from "@/features/resident-management";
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
                icon: UserCircle,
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
            {
                label: "Phương tiện",
                href: VEHICLES_PATH,
                icon: Car01,
                permission: "residents.manage",
                description: "Xe máy, ô tô đăng ký gửi theo căn hộ; căn cứ tính phí gửi xe.",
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
                label: "Thông báo phí",
                href: NOTICES_PATH,
                icon: Mail01,
                permission: "fees.manage",
                description: "Phiếu thông báo kèm mã VietQR, email thông báo / nhắc nợ, thanh toán trực tuyến.",
            },
            {
                label: "Thống kê",
                href: REPORTS_PATH,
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
                icon: Users01,
                permission: "accounts.manage",
                description: "Tạo, phân quyền, khoá và xoá tài khoản thành viên BQT.",
            },
        ],
    },
];

/** Lọc menu theo quyền, bỏ các nhóm không còn mục nào. */
export const getVisibleNavGroups = (can: (permission: Permission) => boolean) =>
    NAV_GROUPS.map((group) => ({ ...group, items: group.items.filter((item) => !item.permission || can(item.permission)) })).filter(
        (group) => group.items.length > 0,
    );
