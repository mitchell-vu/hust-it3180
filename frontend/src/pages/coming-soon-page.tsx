import { Tool02 } from "@untitledui/icons";
import { PageContainer, PageHeader } from "@/components/ui/page-header";
import { StatusView } from "@/components/ui/status-view";

/** Trang tạm cho các chức năng V1 chưa làm. */
export const ComingSoonPage = ({ title, description }: { title: string; description: string }) => (
    <PageContainer>
        <PageHeader title={title} description={description} />
        <StatusView icon={Tool02} title="Chức năng đang được phát triển" description="Màn hình này sẽ có trong các bản cập nhật tiếp theo của phiên bản 1.0." />
    </PageContainer>
);
