import { BarChartSquare02 } from "@untitledui/icons";
import { PageContainer, PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton/skeleton";
import { StatusView } from "@/components/ui/status-view";
import { Button } from "@/components/untitledui/base/buttons/button";
import { ROLE_LABELS } from "@/features/auth";
import { useDashboardViewModel } from "../viewmodels/use-dashboard-view-model";

export const DashboardView = () => {
    const { user, sections, error, retry } = useDashboardViewModel();
    return (
        <PageContainer>
            <PageHeader title={user ? `Xin chào, ${user.name}` : "Tổng quan"} description={user ? ROLE_LABELS[user.role] : undefined} />
            {error ? (
                <StatusView icon={BarChartSquare02} title="Không tải được tổng quan" description={error} actions={<Button onPress={retry}>Thử lại</Button>} />
            ) : sections ? (
                sections.map(({ title, metrics }) => (
                    <section key={title} className="flex flex-col gap-3">
                        <h2 className="text-lg font-semibold text-primary">{title}</h2>
                        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                            {metrics.map(({ label, value }) => (
                                <div key={label} className="rounded-xl border border-secondary bg-primary p-4">
                                    <dt className="text-sm text-tertiary">{label}</dt>
                                    <dd className="mt-1 text-lg font-semibold text-primary">{value}</dd>
                                </div>
                            ))}
                        </dl>
                    </section>
                ))
            ) : (
                <div aria-busy="true" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {["one", "two", "three", "four"].map((id) => (
                        <Skeleton key={id} className="h-24 rounded-xl" />
                    ))}
                </div>
            )}
        </PageContainer>
    );
};
