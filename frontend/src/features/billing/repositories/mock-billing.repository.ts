import { AppError } from "@/core/errors";
import type { ResidenceSnapshot } from "@/features/resident-management";
import { MOCK_FEE_CAMPAIGNS } from "@/mocks/mock-billing-data";
import { simulateLatency } from "@/mocks/mock-database";
import { createMockResidenceData } from "@/mocks/mock-residence-data";
import { type Fee, type FeeDraft, createCharges, validateFee, validatePayment } from "../models/billing.model";
import type { BillingRepository } from "./billing.repository";

const STORAGE_KEY = "bluemoon.mock-db.billing";

export class MockBillingRepository implements BillingRepository {
    private readonly loadResidence: () => Promise<ResidenceSnapshot>;

    constructor(loadResidence: () => Promise<ResidenceSnapshot>) {
        this.loadResidence = loadResidence;
    }

    async list() {
        await simulateLatency(300);
        return this.read();
    }

    async save(draft: FeeDraft, id?: string) {
        const residence = id ? undefined : await this.loadResidence();
        return this.update((fees) => {
            const values = validateFee(draft, fees, id);
            if (!id && residence) {
                const charges = createCharges(values.type, values.rate, residence);
                if (!charges.length) throw new AppError("Cần có hộ khẩu trước khi lập đợt thu.");
                return [{ ...values, id: crypto.randomUUID(), charges, payments: [] }, ...fees];
            }

            const fee = this.find(fees, id);
            if (fee.payments.length && (fee.rate !== values.rate || fee.type !== values.type || fee.period !== values.period)) {
                throw new AppError("Đợt đã phát sinh thanh toán. Chỉ có thể sửa tên khoản thu.");
            }
            const charges =
                fee.rate === values.rate && fee.type === values.type
                    ? fee.charges
                    : fee.charges.map((charge) => {
                          const due = values.type === "contribution" ? 0 : Math.round(charge.area * values.rate);
                          if (!Number.isSafeInteger(due) || (values.type !== "contribution" && due <= 0)) throw new AppError("Số tiền phải thu không hợp lệ.");
                          return { ...charge, due };
                      });
            return fees.map((item) => (item.id === id ? { ...fee, ...values, charges } : item));
        });
    }

    async remove(id: string) {
        return this.update((fees) => {
            if (this.find(fees, id).payments.length) throw new AppError("Không thể xóa đợt đã phát sinh thanh toán.");
            return fees.filter((fee) => fee.id !== id);
        });
    }

    async collect(feeId: string, householdId: string, input: string) {
        return this.update((fees) => {
            const fee = this.find(fees, feeId);
            const amount = validatePayment(fee, householdId, input);
            const payment = { id: crypto.randomUUID(), householdId, amount, at: new Date().toISOString() };
            return fees.map((item) => (item.id === feeId ? { ...fee, payments: [...fee.payments, payment] } : item));
        });
    }

    private find(fees: Fee[], id?: string) {
        const fee = fees.find((item) => item.id === id);
        if (!fee) throw new AppError("Đợt thu không còn tồn tại.");
        return fee;
    }

    private read(): Fee[] {
        const stored = localStorage.getItem(STORAGE_KEY);
        return stored ? (JSON.parse(stored) as Fee[]) : this.createSeedFees();
    }

    private createSeedFees(): Fee[] {
        const residence = createMockResidenceData();
        return MOCK_FEE_CAMPAIGNS.map((fee) => ({
            ...fee,
            charges: createCharges(fee.type, fee.rate, residence),
            payments: fee.payments.map((payment) => ({ ...payment })),
        }));
    }

    private update(change: (fees: Fee[]) => Fee[]) {
        const commit = () => {
            const fees = change(this.read());
            localStorage.setItem(STORAGE_KEY, JSON.stringify(fees));
            return fees;
        };
        return navigator.locks ? navigator.locks.request(STORAGE_KEY, commit) : commit();
    }
}
