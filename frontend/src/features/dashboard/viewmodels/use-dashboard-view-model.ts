import { useEffect, useState } from "react";
import { getErrorMessage } from "@/core/errors";
import { useAuthSession } from "@/features/auth";
import { billingRepository, formatMoney, summarizeFee } from "@/features/billing";
import { residenceRepository } from "@/features/resident-management";

type Metric = { label: string; value: string | number };
type Section = { title: string; metrics: Metric[] };

export const useDashboardViewModel = () => {
    const { can, user } = useAuthSession();
    const showResidence = can("residents.manage");
    const showBilling = can("reports.view");
    const [result, setResult] = useState<{ sections?: Section[]; error?: string }>({});
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let active = true;
        Promise.all([showResidence ? residenceRepository.list() : undefined, showBilling ? billingRepository.list() : undefined])
            .then(([residence, fees]) => {
                if (!active) return;
                const sections: Section[] = [];
                if (residence)
                    sections.push({
                        title: "Dân cư",
                        metrics: [
                            { label: "Căn hộ", value: residence.apartments.length },
                            { label: "Hộ khẩu", value: residence.households.length },
                            { label: "Nhân khẩu đang cư trú", value: residence.residents.filter((item) => item.status === "active").length },
                            { label: "Đăng ký tạm trú / tạm vắng", value: residence.stays.length },
                        ],
                    });
                if (fees) {
                    const totals = fees.map(summarizeFee);
                    sections.push({
                        title: "Thu phí",
                        metrics: [
                            { label: "Đợt thu", value: fees.length },
                            { label: "Tổng đã thu", value: formatMoney(totals.reduce((sum, item) => sum + item.paid, 0)) },
                            { label: "Tổng còn phải thu", value: formatMoney(totals.reduce((sum, item) => sum + item.remaining, 0)) },
                        ],
                    });
                }
                setResult({ sections });
            })
            .catch((error: unknown) => {
                if (active) setResult({ error: getErrorMessage(error) });
            });
        return () => {
            active = false;
        };
    }, [attempt, showBilling, showResidence]);

    return {
        user,
        ...result,
        retry: () => {
            setResult({});
            setAttempt((current) => current + 1);
        },
    };
};
