import { BarChartSquare02 } from "@untitledui/icons";
import { PageContainer, PageHeader } from "@/components/ui/page-header";
import { StatusView } from "@/components/ui/status-view";
import { ROLE_LABELS, useAuthSession } from "@/features/auth";

export const HomePage = () => {
    const { user } = useAuthSession();

    return (
        <PageContainer>
            <PageHeader title={`Xin chào, ${user?.name}`} description={user ? `Bạn đang đăng nhập với vai trò ${ROLE_LABELS[user.role]}.` : undefined} />
            <StatusView
                icon={BarChartSquare02}
                title="Bảng tổng quan đang được phát triển"
                description="Số liệu dân cư và tình hình thu phí sẽ hiển thị ở đây khi các chức năng quản lý dân cư và thu phí hoàn thành."
            />
        </PageContainer>
    );
};
