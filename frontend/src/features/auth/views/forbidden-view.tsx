import { HomeLine, Lock01 } from "@untitledui/icons";
import { StatusView } from "@/components/ui/status-view";
import { Button } from "@/components/untitledui/base/buttons/button";

/** Trang 403: đã đăng nhập nhưng vai trò hiện tại không có quyền vào trang này. */
export const ForbiddenView = () => (
    <StatusView
        icon={Lock01}
        title="Bạn không có quyền truy cập"
        description="Vai trò của bạn chưa được cấp quyền cho chức năng này. Liên hệ quản trị viên nếu cần thêm quyền."
        actions={
            <Button color="secondary" size="lg" iconLeading={HomeLine} href="/">
                Về trang tổng quan
            </Button>
        }
    />
);
