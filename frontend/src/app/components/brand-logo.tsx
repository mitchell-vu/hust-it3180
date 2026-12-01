import { UntitledLogoMinimal } from "@/components/untitledui/foundations/logo/untitledui-logo-minimal";

/** Logo BlueMoon: biểu tượng của UntitledUI + tên ứng dụng. */
export const BrandLogo = ({ compact }: { compact?: boolean }) => (
    <div className="flex items-center gap-2.5">
        <UntitledLogoMinimal className={compact ? "size-7" : "size-8"} />
        <div className="flex flex-col">
            <span className="text-md leading-tight font-semibold text-primary">BlueMoon</span>
            {!compact && <span className="text-xs text-tertiary">Quản lý chung cư</span>}
        </div>
    </div>
);
