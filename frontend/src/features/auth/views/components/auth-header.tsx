import type { ReactNode } from "react";
import { BackgroundPattern } from "@/components/untitledui/shared-assets/background-patterns";

interface AuthHeaderProps {
    /** Logo hoặc FeaturedIcon hiển thị trên lưới nền. */
    icon: ReactNode;
    title: ReactNode;
    description?: ReactNode;
}

/** Phần đầu dùng chung cho các màn xác thực: icon nằm trên lưới mờ, tiêu đề và mô tả căn giữa. */
export const AuthHeader = ({ icon, title, description }: AuthHeaderProps) => (
    <header className="relative flex flex-col items-center gap-6 text-center">
        <BackgroundPattern pattern="grid" className="absolute top-0 left-1/2 z-0 -translate-x-1/2 -translate-y-[38%] max-md:hidden" />
        <BackgroundPattern pattern="grid" size="md" className="absolute top-0 left-1/2 z-0 -translate-x-1/2 -translate-y-[38%] md:hidden" />

        <div className="relative z-10">{icon}</div>

        <div className="relative z-10 flex flex-col gap-2 md:gap-3">
            <h1 className="text-display-xs font-semibold text-primary md:text-display-sm">{title}</h1>
            {description && <p className="text-md text-tertiary">{description}</p>}
        </div>
    </header>
);
