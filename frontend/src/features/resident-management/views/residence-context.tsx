import type { ResidenceKind } from "../models/residence.model";
import { residenceRepository } from "../resident-management.container";
import { useApartmentHouseholds, useResidenceHistory } from "../viewmodels/use-residence-lookups";

interface ResidenceContextProps {
    kind: ResidenceKind;
    recordId: string;
}

const historyDate = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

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
                    <ol className="mt-2 max-h-52 space-y-3 overflow-y-auto">
                        {history.map((entry) => (
                            <li key={entry.id}>
                                <p className="text-secondary">{entry.text}</p>
                                <time className="text-xs text-tertiary" dateTime={entry.at}>
                                    {historyDate.format(new Date(entry.at))}
                                </time>
                            </li>
                        ))}
                    </ol>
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
                            {item.code} · {item.memberCount} người đang cư trú
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="mt-2 text-tertiary">Chưa có hộ khẩu liên kết.</p>
            )}
        </section>
    );
};
