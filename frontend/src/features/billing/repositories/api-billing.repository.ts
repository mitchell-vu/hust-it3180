import { translateApiError } from "@/core/http/api-error";
import { httpClient } from "@/core/http/http-client";
import { type Paginated, fetchAllPages } from "@/core/http/paginate-all";
import type {
    DebtRow,
    FeeReport,
    PaymentReport,
    PaymentReportFilter,
    ReportApartment,
    ReportFilter,
    Statement,
    StatementFilter,
} from "../models/billing-report.model";
import {
    type Fee,
    type FeeBase,
    type FeeDraft,
    type FeeListQuery,
    type FeePage,
    type FeeRow,
    type FeeSummary,
    type FeeTotals,
    type FeeType,
    type ParkingRates,
    type Payment,
    type PaymentDraft,
    type PaymentSource,
    type Receipt,
    type UtilityApartment,
    hasNoRate,
    toUtilityAmounts,
} from "../models/billing.model";
import type { FeeNotices, NoticeItem, NoticeKind, NoticeStatus, OnlinePayment, OnlinePaymentStatus, PaymentSettings, SendResult } from "../models/notice.model";
import type { BillingRepository } from "./billing.repository";

/* ---------- Dạng dữ liệu của API ---------- */

interface FeeBaseDto {
    id: string;
    name: string;
    type: FeeType;
    period: string;
    rate: number;
    parkingRates: ParkingRates | null;
    dueDate: string;
    description: string | null;
}

interface FeeSummaryDto extends FeeBaseDto {
    chargeCount: number;
    paymentCount: number;
    summary: FeeTotals;
}

interface ChargeDto {
    apartmentId: string;
    apartmentCode: string;
    householdCode: string | null;
    ownerName: string | null;
    area: number;
    due: number;
    vehicles: { motorbike: number; car: number } | null;
    paid: number;
    remaining: number;
    completed: boolean;
    overdue: boolean;
}

interface PaymentDto {
    id: string;
    receiptNo: number;
    source: PaymentSource;
    apartmentId: string;
    amount: number;
    payerName: string;
    note: string | null;
    paidAt: string;
    voidedAt: string | null;
    voidReason: string | null;
}

interface ReceiptDto extends PaymentDto {
    amountInWords: string;
    fee: FeeBaseDto;
    apartmentCode: string;
    householdCode: string | null;
    ownerName: string | null;
    collectedByName: string | null;
    voidedByName: string | null;
}

interface FeeDetailDto extends FeeSummaryDto {
    charges: ChargeDto[];
    payments: PaymentDto[];
}

/* ---------- API → model ---------- */

const toBase = ({ id, name, type, period, rate, parkingRates, dueDate, description }: FeeBaseDto): FeeBase => ({
    id,
    name,
    type,
    period,
    rate,
    ...(parkingRates && { parkingRates }),
    dueDate,
    description: description ?? "",
});

const toSummary = (dto: FeeSummaryDto): FeeSummary => ({
    ...toBase(dto),
    ...dto.summary,
    chargeCount: dto.chargeCount,
    paymentCount: dto.paymentCount,
});

const toRow = ({ ownerName, householdCode, vehicles, ...row }: ChargeDto): FeeRow => ({
    ...row,
    owner: ownerName ?? "",
    householdCode: householdCode ?? "",
    ...(vehicles && { vehicles }),
});

const toPayment = (dto: PaymentDto): Payment => ({
    id: dto.id,
    receiptNo: dto.receiptNo,
    source: dto.source,
    apartmentId: dto.apartmentId,
    amount: dto.amount,
    at: dto.paidAt,
    payer: dto.payerName,
    note: dto.note ?? "",
    ...(dto.voidedAt && { voided: { at: dto.voidedAt, reason: dto.voidReason ?? "" } }),
});

const toReceipt = (dto: ReceiptDto): Receipt => ({
    ...toPayment(dto),
    amountInWords: dto.amountInWords,
    fee: toBase(dto.fee),
    apartmentCode: dto.apartmentCode,
    householdCode: dto.householdCode ?? "",
    owner: dto.ownerName ?? "",
    collectedBy: dto.collectedByName ?? "",
    voidedBy: dto.voidedByName ?? "",
});

const toFee = (dto: FeeDetailDto): Fee => ({ ...toSummary(dto), rows: dto.charges.map(toRow), payments: dto.payments.map(toPayment) });

const toBody = (draft: FeeDraft) => ({
    name: draft.name.trim(),
    type: draft.type,
    period: draft.period,
    // Phí gửi xe không có đơn giá trong đợt (backend dùng đơn giá gửi xe hiện hành).
    rate: hasNoRate(draft.type) ? undefined : Number(draft.rate),
    dueDate: draft.dueDate,
    description: draft.description.trim(),
});

const reportQuery = ({ period, type }: ReportFilter) => ({ period, type });

interface NoticeItemDto extends Omit<NoticeItem, "householdCode" | "owner" | "headName" | "email" | "qr" | "history"> {
    householdCode: string | null;
    ownerName: string | null;
    headName: string | null;
    email: string | null;
    qr: NoticeItem["qr"] | null;
    history: { notices: number; reminders: number; lastSentAt: string | null; lastStatus: NoticeStatus | null };
}

interface OnlinePaymentDto extends Omit<OnlinePayment, "note" | "reference" | "payment"> {
    note: string | null;
    reference: string | null;
    payment: OnlinePayment["payment"] | null;
}

const toOnlinePayment = ({ note, reference, payment, ...rest }: OnlinePaymentDto): OnlinePayment => ({
    ...rest,
    note: note ?? "",
    reference: reference ?? "",
    ...(payment && { payment }),
});

/** Lỗi theo trường của API → tên trường trên form thu tiền. */
const translatePaymentError = translateApiError({}, { payerName: "payer" });

export class ApiBillingRepository implements BillingRepository {
    async list(query: FeeListQuery): Promise<FeePage> {
        const result = await httpClient.get<Paginated<FeeSummaryDto>>("/fees", { ...query });
        return { items: result.items.map(toSummary), total: result.total, totalPages: result.totalPages };
    }

    async get(id: string): Promise<Fee> {
        return toFee(await httpClient.get<FeeDetailDto>(`/fees/${id}`));
    }

    async save(draft: FeeDraft, id?: string): Promise<Fee> {
        const body = toBody(draft);
        const dto = await (id ? httpClient.patch<FeeDetailDto>(`/fees/${id}`, body) : httpClient.post<FeeDetailDto>("/fees", body)).catch(translateApiError());
        return toFee(dto);
    }

    async remove(id: string): Promise<void> {
        await httpClient.delete(`/fees/${id}`).catch(translateApiError());
    }

    async syncCharges(id: string): Promise<{ added: number }> {
        return httpClient.post<{ added: number }>(`/fees/${id}/charges/sync`).catch(translateApiError());
    }

    async collect(feeId: string, apartmentId: string, draft: PaymentDraft): Promise<Payment> {
        const body = { apartmentId, amount: Number(draft.amount.trim()), payerName: draft.payer.trim(), note: draft.note.trim() };
        return toPayment(await httpClient.post<PaymentDto>(`/fees/${feeId}/payments`, body).catch(translatePaymentError));
    }

    async voidPayment(feeId: string, paymentId: string, reason: string): Promise<Payment> {
        return toPayment(await httpClient.post<PaymentDto>(`/fees/${feeId}/payments/${paymentId}/void`, { reason: reason.trim() }).catch(translateApiError()));
    }

    async receipt(feeId: string, paymentId: string): Promise<Receipt> {
        return toReceipt(await httpClient.get<ReceiptDto>(`/fees/${feeId}/payments/${paymentId}/receipt`));
    }

    async setUtilityAmounts(id: string, amounts: Record<string, string>): Promise<Fee> {
        const body = { amounts: toUtilityAmounts(amounts) };
        return toFee(await httpClient.put<FeeDetailDto>(`/fees/${id}/charges`, body).catch(translateApiError()));
    }

    /** Màn nhập số tiền thu hộ cần đủ mọi căn (một dòng / căn, import CSV theo mã căn) nên tải hết, chỉ khi mở màn đó. */
    async utilityApartments(): Promise<UtilityApartment[]> {
        const apartments = await fetchAllPages<{ id: string; code: string; ownerName: string | null }>("/apartments", { sortBy: "code" });
        return apartments.map(({ id, code, ownerName }) => ({ id, code, owner: ownerName ?? "" }));
    }

    async getParkingRates(): Promise<ParkingRates> {
        return httpClient.get<ParkingRates>("/settings/parking-rates");
    }

    async saveParkingRates(rates: ParkingRates): Promise<ParkingRates> {
        return httpClient.put<ParkingRates>("/settings/parking-rates", rates).catch(translateApiError());
    }

    async feeReport(filter: ReportFilter): Promise<FeeReport> {
        const dto = await httpClient.get<{ periods: string[]; totals: FeeReport["totals"]; items: (FeeTotals & { fee: FeeBaseDto })[] }>(
            "/reports/fees",
            reportQuery(filter),
        );
        return { periods: dto.periods, totals: dto.totals, items: dto.items.map(({ fee, ...totals }) => ({ ...totals, fee: toBase(fee) })) };
    }

    async debtReport(filter: ReportFilter): Promise<DebtRow[]> {
        const dto = await httpClient.get<{ items: (ChargeDto & { fee: FeeBaseDto })[] }>("/reports/debts", reportQuery(filter));
        return dto.items.map(({ fee, ...row }) => ({ ...toRow(row), fee: toBase(fee) }));
    }

    async reportApartments(): Promise<ReportApartment[]> {
        const dto = await httpClient.get<{ items: { apartmentId: string; apartmentCode: string; householdCode: string | null; ownerName: string | null }[] }>(
            "/reports/apartments",
        );
        return dto.items.map((item) => ({
            id: item.apartmentId,
            label: item.apartmentCode + (item.householdCode ? ` - ${item.householdCode}` : "") + (item.ownerName ? ` - ${item.ownerName}` : ""),
        }));
    }

    async paymentReport(filter: PaymentReportFilter): Promise<PaymentReport> {
        type Count = { amount: number; count: number };
        const dto = await httpClient.get<{
            totals: PaymentReport["totals"];
            byDay: (Count & { date: string })[];
            byType: (Count & { type: FeeType })[];
            byCollector: (Count & { collectedByName: string | null })[];
            items: (PaymentDto & { fee: FeeBaseDto; apartmentCode: string; householdCode: string | null; collectedByName: string | null })[];
        }>("/reports/payments", { from: filter.from, to: filter.to, type: filter.type });
        return {
            totals: dto.totals,
            byDay: dto.byDay,
            byType: dto.byType,
            byCollector: dto.byCollector.map(({ collectedByName, ...total }) => ({ ...total, collectedBy: collectedByName ?? "" })),
            items: dto.items.map((item) => ({
                ...toPayment(item),
                fee: toBase(item.fee),
                apartmentCode: item.apartmentCode,
                householdCode: item.householdCode ?? "",
                collectedBy: item.collectedByName ?? "",
            })),
        };
    }

    async statement(apartmentId: string, { type, fromPeriod, toPeriod }: StatementFilter): Promise<Statement> {
        const dto = await httpClient.get<{ totals: Statement["totals"]; items: (ChargeDto & { fee: FeeBaseDto; payments: PaymentDto[] })[] }>(
            `/reports/apartments/${apartmentId}`,
            { type, fromPeriod, toPeriod },
        );
        return {
            totals: dto.totals,
            items: dto.items.map(({ fee, payments, ...row }) => ({ ...toRow(row), fee: toBase(fee), payments: payments.map(toPayment) })),
        };
    }

    async getPaymentSettings(): Promise<PaymentSettings | undefined> {
        const dto = await httpClient.get<(PaymentSettings & { updatedAt: string }) | null>("/settings/payment");
        return dto ? { bankBin: dto.bankBin, bankName: dto.bankName, accountNo: dto.accountNo, accountName: dto.accountName } : undefined;
    }

    async savePaymentSettings(settings: PaymentSettings): Promise<PaymentSettings> {
        const dto = await httpClient.put<PaymentSettings>("/settings/payment", settings).catch(translateApiError());
        return { bankBin: dto.bankBin, bankName: dto.bankName, accountNo: dto.accountNo, accountName: dto.accountName };
    }

    async notices(feeId: string, options: { apartmentId?: string; unpaidOnly?: boolean } = {}): Promise<FeeNotices> {
        const dto = await httpClient.get<{ fee: FeeNotices["fee"]; bank: PaymentSettings | null; items: NoticeItemDto[] }>(`/fees/${feeId}/notices`, {
            apartmentId: options.apartmentId,
            unpaidOnly: options.unpaidOnly === undefined ? undefined : String(options.unpaidOnly),
        });
        return {
            fee: dto.fee,
            ...(dto.bank && { bank: dto.bank }),
            items: dto.items.map(({ householdCode, ownerName, headName, email, qr, history, ...item }) => ({
                ...item,
                householdCode: householdCode ?? "",
                owner: ownerName ?? "",
                headName: headName ?? "",
                email: email ?? "",
                ...(qr && { qr }),
                history: {
                    notices: history.notices,
                    reminders: history.reminders,
                    ...(history.lastSentAt && { lastSentAt: history.lastSentAt }),
                    ...(history.lastStatus && { lastStatus: history.lastStatus }),
                },
            })),
        };
    }

    async sendNotices(feeId: string, kind: NoticeKind, apartmentIds?: string[]): Promise<SendResult> {
        const dto = await httpClient
            .post<{
                sent: number;
                skipped: number;
                failed: number;
                items: { apartmentCode: string; status: NoticeStatus; email: string | null; error: string | null }[];
            }>(`/fees/${feeId}/notices/send`, { kind, apartmentIds })
            .catch(translateApiError());
        return { ...dto, items: dto.items.map((item) => ({ ...item, email: item.email ?? "", error: item.error ?? "" })) };
    }

    async onlinePayments(status?: OnlinePaymentStatus): Promise<OnlinePayment[]> {
        const dto = await httpClient.get<{ items: OnlinePaymentDto[] }>("/online-payments", { status });
        return dto.items.map(toOnlinePayment);
    }

    async assignOnlinePayment(id: string, feeId: string, apartmentId: string): Promise<OnlinePayment> {
        return toOnlinePayment(await httpClient.post<OnlinePaymentDto>(`/online-payments/${id}/assign`, { feeId, apartmentId }).catch(translateApiError()));
    }

    async ignoreOnlinePayment(id: string, note: string): Promise<OnlinePayment> {
        return toOnlinePayment(await httpClient.post<OnlinePaymentDto>(`/online-payments/${id}/ignore`, { note: note.trim() }).catch(translateApiError()));
    }
}
