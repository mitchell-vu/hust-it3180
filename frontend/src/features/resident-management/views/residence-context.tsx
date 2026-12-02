import { useQuery } from "@tanstack/react-query";
import { getErrorMessage } from "@/core/errors";
import { describeHistory } from "../models/residence-history";
import { type ResidenceKind, type ResidenceSnapshot } from "../models/residence.model";
import { residenceKeys } from "../residence.queries";
import { residenceRepository } from "../resident-management.container";

interface ResidenceContextProps {
    kind: ResidenceKind;
    recordId: string;
    data: ResidenceSnapshot;
}

const historyDate = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

export const ResidenceContext = ({ kind, recordId, data }: ResidenceContextProps) => {
    const historyQuery = useQuery({
        queryKey: residenceKeys.history(kind, recordId),
        queryFn: () => residenceRepository.history(kind, recordId),
    });
    const history = describeHistory(historyQuery.data ?? [], data);
    const households = kind === "apartments" ? data.households.filter((item) => item.apartmentId === recordId) : undefined;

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
            <section className="border-t border-secondary pt-4 text-sm">
                <h3 className="font-semibold text-primary">Lịch sử thay đổi</h3>
                {historyQuery.isPending ? (
                    <p className="mt-2 text-tertiary">Đang tải lịch sử…</p>
                ) : historyQuery.isError ? (
                    <p className="mt-2 text-error-primary">{getErrorMessage(historyQuery.error)}</p>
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
