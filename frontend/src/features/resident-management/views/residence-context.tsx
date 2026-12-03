import { HomeLine, Users01 } from "@untitledui/icons";
import { Badge } from "@/components/untitledui/base/badges/badges";
import { FeaturedIcon } from "@/components/untitledui/foundations/featured-icon/featured-icon";
import type { ResidenceKind } from "../models/residence.model";
import { residenceRepository } from "../resident-management.container";
import { useApartmentHouseholds, useResidenceHistory } from "../viewmodels/use-residence-lookups";
import { ResidenceHistoryList } from "./residence-history-list";

interface ResidenceContextProps {
    kind: ResidenceKind;
    recordId: string;
}

export const ResidenceContext = ({ kind, recordId }: ResidenceContextProps) => {
    const { history, loading, error } = useResidenceHistory(residenceRepository, kind, recordId);

    return (
        <>
            {kind === "apartments" && <ApartmentHouseholds apartmentId={recordId} />}
            <section className="border-t border-secondary pt-4 text-sm">
                <h3 className="font-semibold text-primary">Lịch sử thay đổi</h3>
                {loading ? (
                    <p className="mt-2 text-tertiary">Đang tải lịch sử…</p>
                ) : error ? (
                    <p className="mt-2 text-error-primary">{error}</p>
                ) : history.length ? (
                    <div className="mt-3">
                        <ResidenceHistoryList kind={kind} items={history} />
                    </div>
                ) : (
                    <p className="mt-2 text-tertiary">Chưa có thay đổi.</p>
                )}
            </section>
        </>
    );
};

/** Các hộ khẩu đang gắn với căn hộ: mỗi hộ một thẻ có mã hộ, chủ hộ và số người đang cư trú. */
const ApartmentHouseholds = ({ apartmentId }: { apartmentId: string }) => {
    const { households, loading, error } = useApartmentHouseholds(residenceRepository, apartmentId);

    return (
        <section className="flex flex-col gap-3 border-t border-secondary pt-4 text-sm">
            <div className="flex items-center gap-2">
                <h3 className="font-semibold text-primary">Hộ khẩu liên kết</h3>
                {!loading && !error && (
                    <Badge size="sm" color="gray" type="modern">
                        {households.length}
                    </Badge>
                )}
            </div>
            {loading ? (
                <p className="text-tertiary">Đang tải hộ khẩu…</p>
            ) : error ? (
                <p className="text-error-primary">{error}</p>
            ) : households.length ? (
                <ul className="flex flex-col gap-2">
                    {households.map((item) => (
                        <li key={item.id} className="flex items-center gap-3 rounded-xl bg-primary p-3 shadow-xs ring-1 ring-secondary ring-inset">
                            <FeaturedIcon icon={HomeLine} size="md" theme="light" color="brand" className="shrink-0" />
                            <div className="flex min-w-0 flex-1 flex-col">
                                <span className="font-semibold whitespace-nowrap text-primary">{item.code}</span>
                                <span className="truncate text-tertiary">{item.headName ? `Chủ hộ: ${item.headName}` : "Chưa có chủ hộ"}</span>
                            </div>
                            <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-tertiary">
                                <Users01 className="size-4 text-fg-quaternary" aria-hidden="true" />
                                {item.memberCount} người đang ở
                            </span>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="rounded-xl border border-dashed border-secondary px-3 py-4 text-center text-tertiary">Chưa có hộ khẩu liên kết.</p>
            )}
        </section>
    );
};
