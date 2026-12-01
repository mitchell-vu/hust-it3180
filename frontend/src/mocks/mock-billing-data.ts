export const MOCK_FEE_CAMPAIGNS = [
    {
        id: "fee-demo-service",
        name: "Phí dịch vụ tháng 11",
        type: "service",
        period: "2026-11",
        rate: 10000,
        payments: [
            { id: "payment-demo-01", householdId: "hh-01", amount: 725000, at: "2026-11-10T02:30:00.000Z" },
            { id: "payment-demo-02", householdId: "hh-02", amount: 300000, at: "2026-11-12T03:00:00.000Z" },
        ],
    },
    {
        id: "fee-demo-management",
        name: "Phí quản lý tháng 11",
        type: "management",
        period: "2026-11",
        rate: 7000,
        payments: [],
    },
    {
        id: "fee-demo-contribution",
        name: "Quỹ vì người nghèo",
        type: "contribution",
        period: "2026-10",
        rate: 100000,
        payments: [{ id: "payment-demo-03", householdId: "hh-02", amount: 150000, at: "2026-10-18T07:30:00.000Z" }],
    },
] as const;
