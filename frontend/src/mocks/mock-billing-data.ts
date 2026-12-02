import type { Fee, Payment } from "@/features/billing/models/billing.model";

type SeedFee = Omit<Fee, "charges">;

const pay = (id: string, apartmentId: string, amount: number, at: string, payer: string, note = ""): Payment => ({ id, apartmentId, amount, at, payer, note });

/** Đợt thu mẫu. Số phải thu được lập cho mọi căn hộ trong `mock-residence-data` khi nạp lần đầu. */
export const MOCK_FEE_CAMPAIGNS: SeedFee[] = [
    {
        id: "fee-demo-service",
        name: "Phí dịch vụ tháng 11",
        type: "service",
        period: "2026-11",
        rate: 10000,
        dueDate: "2026-12-15",
        description: "Vệ sinh, an ninh và bảo dưỡng khu vực chung.",
        payments: [
            pay("payment-demo-01", "ap-0601", 725000, "2026-11-10T02:30:00.000Z", "Nguyễn Minh An"),
            pay("payment-demo-02", "ap-0802", 300000, "2026-11-12T03:00:00.000Z", "Trần Mỹ Linh", "Nộp trước một phần"),
            pay("payment-demo-04", "ap-1102", 910000, "2026-11-13T03:00:00.000Z", "Ngô Thành Đạt"),
            pay("payment-demo-05", "ap-1401", 450000, "2026-11-14T03:00:00.000Z", "Vũ Quốc Bảo"),
        ],
    },
    {
        id: "fee-demo-management",
        name: "Phí quản lý tháng 11",
        type: "management",
        period: "2026-11",
        rate: 7000,
        dueDate: "2026-12-15",
        description: "",
        payments: [],
    },
    {
        id: "fee-demo-contribution",
        name: "Quỹ vì người nghèo",
        type: "contribution",
        period: "2026-10",
        rate: 100000,
        dueDate: "2026-10-31",
        description: "Phối hợp với tổ dân phố, đóng góp tự nguyện.",
        payments: [pay("payment-demo-03", "ap-0802", 150000, "2026-10-18T07:30:00.000Z", "Trần Mỹ Linh")],
    },
    {
        id: "fee-demo-service-oct",
        name: "Phí dịch vụ tháng 10",
        type: "service",
        period: "2026-10",
        rate: 9500,
        dueDate: "2026-11-15",
        description: "",
        payments: [
            pay("payment-demo-06", "ap-0904", 646000, "2026-10-12T03:00:00.000Z", "Lê Hoàng Nam"),
            pay("payment-demo-09", "ap-0601", 688750, "2026-10-20T03:00:00.000Z", "Nguyễn Minh An"),
            {
                ...pay("payment-demo-10", "ap-1603", 500000, "2026-10-21T03:00:00.000Z", "Đỗ Thanh Mai"),
                voided: { at: "2026-10-21T04:00:00.000Z", reason: "Nhập nhầm căn hộ" },
            },
        ],
    },
    {
        id: "fee-demo-management-oct",
        name: "Phí quản lý tháng 10",
        type: "management",
        period: "2026-10",
        rate: 7000,
        dueDate: "2026-11-15",
        description: "",
        payments: [pay("payment-demo-07", "ap-1802", 574000, "2026-10-13T03:00:00.000Z", "Bùi Đức Long")],
    },
    {
        id: "fee-demo-contribution-nov",
        name: "Quỹ hỗ trợ đồng bào vùng lũ",
        type: "contribution",
        period: "2026-11",
        rate: 100000,
        dueDate: "2026-12-20",
        description: "Ủng hộ đồng bào miền Trung bị ảnh hưởng bởi lũ.",
        payments: [pay("payment-demo-08", "ap-1603", 200000, "2026-11-18T03:00:00.000Z", "Đỗ Thanh Mai")],
    },
];
