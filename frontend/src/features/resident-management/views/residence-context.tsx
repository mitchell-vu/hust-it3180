import { getRecordHistory } from "../models/residence-history";
import { RESIDENT_STATUSES, type ResidenceKind, type ResidenceSnapshot } from "../models/residence.model";

interface ResidenceContextProps {
    kind: ResidenceKind;
    recordId: string;
    data: ResidenceSnapshot;
}

const historyDate = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

export const ResidenceContext = ({ kind, recordId, data }: ResidenceContextProps) => {
    const history = getRecordHistory(kind, recordId, data);
    const households = kind === "apartments" ? data.households.filter((item) => item.apartmentId === recordId) : undefined;
    const members = kind === "households" ? data.residents.filter((item) => item.householdId === recordId) : undefined;
    const household = kind === "households" ? data.households.find((item) => item.id === recordId) : undefined;

    return (
        <>
            {households && (
                <section className="border-t border-secondary pt-4 text-sm">
                    <h3 className="font-semibold text-primary">Hộ khẩu liên kết</h3>
                    {households.length ? (
                        <ul className="mt-2 space-y-2 text-secondary">
                            {households.map((item) => (
                                <li key={item.id}>
                                    {item.code} · {data.residents.filter((resident) => resident.householdId === item.id && resident.status === "active").length}{" "}
                                    người đang cư trú
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-2 text-tertiary">Chưa có hộ khẩu liên kết.</p>
                    )}
                </section>
            )}
            {members && (
                <section className="border-t border-secondary pt-4 text-sm">
                    <h3 className="font-semibold text-primary">Thành viên trong hộ</h3>
                    {members.length ? (
                        <ul className="mt-2 space-y-2 text-secondary">
                            {members.map((item) => (
                                <li key={item.id}>
                                    {item.name} · {item.id === household?.headId ? "Chủ hộ" : RESIDENT_STATUSES[item.status]}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-2 text-tertiary">Chưa có thành viên.</p>
                    )}
                </section>
            )}
            <section className="border-t border-secondary pt-4 text-sm">
                <h3 className="font-semibold text-primary">Lịch sử thay đổi</h3>
                {history.length ? (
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
