import { AlertCircle } from "@untitledui/icons";
import { FormSection } from "@/components/ui/form/form-section";
import { InlineMeta } from "@/components/ui/inline-meta";
import { Skeleton } from "@/components/ui/skeleton/skeleton";
import { StatusView } from "@/components/ui/status-view";
import { Avatar } from "@/components/untitledui/base/avatar/avatar";
import { Button } from "@/components/untitledui/base/buttons/button";
import { Input } from "@/components/untitledui/base/input/input";
import { ROLE_LABELS } from "@/features/auth";
import { formatDate, getInitials } from "@/utils/format";
import { useProfileViewModel } from "../viewmodels/use-profile-view-model";

export const ProfileForm = () => {
    const vm = useProfileViewModel();

    if (vm.isLoading) return <ProfileFormSkeleton />;
    if (vm.loadError || !vm.profile) {
        return (
            <StatusView
                icon={AlertCircle}
                title="Không tải được thông tin cá nhân"
                description={vm.loadError}
                actions={
                    <Button color="secondary" size="md" onPress={vm.retry}>
                        Thử lại
                    </Button>
                }
            />
        );
    }

    return (
        <form
            noValidate
            onSubmit={(e) => {
                e.preventDefault();
                vm.save();
            }}
            className="flex flex-col"
        >
            <div className="flex items-center gap-4 border-b border-secondary pb-5">
                <Avatar size="2xl" initials={getInitials(vm.profile.name)} />
                <div className="flex min-w-0 flex-col gap-1">
                    <p className="truncate text-lg font-semibold text-primary">{vm.profile.name}</p>
                    <InlineMeta
                        className="text-sm text-tertiary"
                        items={[
                            <span className="font-medium text-secondary">{ROLE_LABELS[vm.profile.role]}</span>,
                            `Tham gia từ ${formatDate(vm.profile.createdAt)}`,
                        ]}
                    />
                </div>
            </div>

            <FormSection title="Họ và tên" description="Tên hiển thị trong hệ thống.">
                <Input
                    aria-label="Họ và tên"
                    name="name"
                    autoComplete="name"
                    value={vm.name}
                    onChange={vm.setName}
                    isInvalid={!!vm.fieldErrors.name}
                    hint={vm.fieldErrors.name}
                />
            </FormSection>

            <FormSection title="Email đăng nhập" description="Chỉ quản trị viên mới đổi được email.">
                <Input aria-label="Email đăng nhập" type="email" value={vm.profile.email} isDisabled />
            </FormSection>

            <FormSection title="Số điện thoại" description="Không bắt buộc.">
                <Input
                    aria-label="Số điện thoại"
                    type="tel"
                    name="phone"
                    autoComplete="tel"
                    placeholder="VD: 0901234567"
                    value={vm.phone}
                    onChange={vm.setPhone}
                    isInvalid={!!vm.fieldErrors.phone}
                    hint={vm.fieldErrors.phone}
                />
            </FormSection>

            <div className="flex flex-col gap-4 pt-5">
                <div className="flex justify-end gap-3">
                    <Button color="secondary" size="md" onPress={vm.reset} isDisabled={!vm.isDirty || vm.isSaving}>
                        Huỷ
                    </Button>
                    <Button type="submit" size="md" isLoading={vm.isSaving} showTextWhileLoading isDisabled={!vm.isDirty}>
                        Lưu thay đổi
                    </Button>
                </div>
            </div>
        </form>
    );
};

/** Giữ chỗ khi đang tải hồ sơ: cùng bố cục với form thật, nhãn giữ nguyên, ô nhập là Skeleton. */
const ProfileFormSkeleton = () => (
    <div aria-busy aria-label="Đang tải thông tin cá nhân" className="flex flex-col">
        <div className="flex items-center gap-4 border-b border-secondary pb-5">
            <Skeleton className="size-16 shrink-0 rounded-full" />
            <div className="flex flex-col gap-2.5">
                <Skeleton className="h-5 w-48" />
                <div className="flex items-center gap-2">
                    <Skeleton className="h-5.5 w-20 rounded-full" />
                    <Skeleton className="h-4 w-36" />
                </div>
            </div>
        </div>
        <FormSection title="Họ và tên" description="Tên hiển thị trong hệ thống.">
            <Skeleton className="h-10 w-full rounded-lg" />
        </FormSection>
        <FormSection title="Email đăng nhập" description="Chỉ quản trị viên mới đổi được email.">
            <Skeleton className="h-10 w-full rounded-lg" />
        </FormSection>
        <FormSection title="Số điện thoại" description="Không bắt buộc.">
            <Skeleton className="h-10 w-full rounded-lg" />
        </FormSection>
    </div>
);
