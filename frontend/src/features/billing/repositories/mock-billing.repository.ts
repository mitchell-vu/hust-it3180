import { AppError } from "@/core/errors";
import type { ResidenceSnapshot } from "@/features/resident-management";
import { MOCK_FEE_CAMPAIGNS } from "@/mocks/mock-billing-data";
import { simulateLatency } from "@/mocks/mock-database";
import { createMockResidenceData } from "@/mocks/mock-residence-data";
import {
    type Fee,
    type FeeDraft,
    type PaymentDraft,
    createCharges,
    recalculateCharges,
    validateFee,
    validatePayment,
    validateVoidReason,
} from "../models/billing.model";
import type { BillingRepository } from "./billing.repository";

/** v2: khoản thu tính theo căn hộ (v1 tính theo hộ khẩu), nên không đọc lại dữ liệu cũ. */
const STORAGE_KEY = "bluemoon.mock-db.billing.v2";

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
                if (!charges.length) throw new AppError("Cần có căn hộ trước khi lập đợt thu.");
                return [{ ...values, id: crypto.randomUUID(), charges, payments: [] }, ...fees];
            }

            const fee = this.find(fees, id);
            if (fee.payments.length && (fee.rate !== values.rate || fee.type !== values.type || fee.period !== values.period)) {
                throw new AppError("Đợt đã phát sinh thanh toán. Chỉ có thể sửa tên, hạn nộp và mô tả.");
            }
            const charges = fee.rate === values.rate && fee.type === values.type ? fee.charges : recalculateCharges(fee.charges, values.type, values.rate);
            return fees.map((item) => (item.id === id ? { ...fee, ...values, charges } : item));
        });
    }

    async remove(id: string) {
        return this.update((fees) => {
            if (this.find(fees, id).payments.length) throw new AppError("Không thể xóa đợt đã phát sinh thanh toán.");
            return fees.filter((fee) => fee.id !== id);
        });
    }

    async syncCharges(id: string) {
        const residence = await this.loadResidence();
        let added = 0;
        const fees = await this.update((fees) => {
            const fee = this.find(fees, id);
            const extra = createCharges(fee.type, fee.rate, residence, new Set(fee.charges.map((charge) => charge.apartmentId)));
            added = extra.length;
            return added ? fees.map((item) => (item.id === id ? { ...fee, charges: [...fee.charges, ...extra] } : item)) : fees;
        });
        return { fees, added };
    }

    async collect(feeId: string, apartmentId: string, draft: PaymentDraft) {
        return this.update((fees) => {
            const fee = this.find(fees, feeId);
            const values = validatePayment(fee, apartmentId, draft);
            const payment = { id: crypto.randomUUID(), apartmentId, ...values, at: new Date().toISOString() };
            return fees.map((item) => (item.id === feeId ? { ...fee, payments: [...fee.payments, payment] } : item));
        });
    }

    async voidPayment(feeId: string, paymentId: string, input: string) {
        return this.update((fees) => {
            const reason = validateVoidReason(input);
            const fee = this.find(fees, feeId);
            const payment = fee.payments.find((item) => item.id === paymentId);
            if (!payment) throw new AppError("Giao dịch không còn tồn tại.");
            if (payment.voided) throw new AppError("Giao dịch đã được huỷ trước đó.");
            const payments = fee.payments.map((item) => (item.id === paymentId ? { ...item, voided: { at: new Date().toISOString(), reason } } : item));
            return fees.map((item) => (item.id === feeId ? { ...fee, payments } : item));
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
