import { toDateOnly } from '../../common/validation/validation.js';
import { type LedgerFee, type LedgerRow, summarize } from './fee-ledger.js';
import type {
  ChargeResponse,
  FeeBaseResponse,
  FeeDetailResponse,
  FeeSummaryResponse,
  PaymentResponse,
} from './fees.schemas.js';
import type { PaymentRow } from './fees.repository.js';

export const toFeeBase = (
  fee: Omit<LedgerFee, 'rows' | 'paymentCount'>,
): FeeBaseResponse => ({
  id: fee.id,
  name: fee.name,
  type: fee.type,
  period: fee.period,
  rate: fee.rate,
  parkingRates:
    fee.parkingMotorbikeRate === null || fee.parkingCarRate === null
      ? null
      : { motorbike: fee.parkingMotorbikeRate, car: fee.parkingCarRate },
  dueDate: toDateOnly(fee.dueDate),
  description: fee.description,
  createdAt: fee.createdAt.toISOString(),
});

export const toFeeSummary = (fee: LedgerFee): FeeSummaryResponse => ({
  ...toFeeBase(fee),
  chargeCount: fee.rows.length,
  paymentCount: fee.paymentCount,
  summary: summarize(fee.rows),
});

export const toChargeResponse = (row: LedgerRow): ChargeResponse => ({
  ...row,
});

export const toPaymentResponse = (payment: PaymentRow): PaymentResponse => ({
  id: payment.id,
  receiptNo: payment.receiptNo,
  chargeId: payment.chargeId,
  source: payment.source,
  apartmentId: payment.charge.apartmentId,
  amount: payment.amount,
  payerName: payment.payerName,
  note: payment.note,
  paidAt: payment.paidAt.toISOString(),
  voidedAt: payment.voidedAt?.toISOString() ?? null,
  voidReason: payment.voidReason,
});

export const toFeeDetail = (
  fee: LedgerFee,
  payments: PaymentRow[],
): FeeDetailResponse => ({
  ...toFeeSummary(fee),
  charges: fee.rows.map(toChargeResponse),
  payments: payments.map(toPaymentResponse),
});
