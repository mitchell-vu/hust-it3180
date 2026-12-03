import { InlineMeta } from "@/components/ui/inline-meta";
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
                    <div className="mt-3 max-h-96 overflow-y-auto overscroll-contain">
                        <ResidenceHistoryList items={history} />
                    </div>
                ) : (
                    <p className="mt-2 text-tertiary">Chưa có thay đổi.</p>
                )}
            </section>
        </>
    );
};

const ApartmentHouseholds = ({ apartmentId }: { apartmentId: string }) => {
    const { households, loading, error } = useApartmentHouseholds(residenceRepository, apartmentId);

    return (
        <section className="border-t border-secondary pt-4 text-sm">
            <h3 className="font-semibold text-primary">Hộ khẩu liên kết</h3>
            {loading ? (
                <p className="mt-2 text-tertiary">Đang tải hộ khẩu…</p>
            ) : error ? (
                <p className="mt-2 text-error-primary">{error}</p>
            ) : households.length ? (
                <ul className="mt-2 space-y-2 text-secondary">
                    {households.map((item) => (
                        <li key={item.id}>
                            <InlineMeta items={[<span className="font-medium text-primary">{item.code}</span>, `${item.memberCount} người đang cư trú`]} />
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="mt-2 text-tertiary">Chưa có hộ khẩu liên kết.</p>
            )}
        </section>
    );
};
