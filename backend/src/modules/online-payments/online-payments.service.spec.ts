import { createHmac } from 'node:crypto';
import {
  signedString,
  type WebhookPayload,
} from './online-payments.schemas.js';
import { OnlinePaymentsService } from './online-payments.service.js';

const SECRET = 'test-webhook-secret-123';
const CHARGE_ID = '1a2b3c4d-5e6f-4000-8000-000000000001';
const sign = (payload: WebhookPayload) =>
  createHmac('sha256', SECRET).update(signedString(payload)).digest('hex');
const payload = (extra: Partial<WebhookPayload> = {}): WebhookPayload => ({
  externalId: 'GW-1',
  amount: 300_000,
  content: 'MBVCB bm1a2b3c4d5e 1203 chuyen khoan',
  paidAt: '2026-12-01T03:00:00.000Z',
  ...extra,
});

describe('OnlinePaymentsService', () => {
  const tx = {
    $queryRaw: vi.fn(),
    feeCharge: { findUniqueOrThrow: vi.fn() },
    feePayment: { aggregate: vi.fn(), create: vi.fn() },
    onlinePayment: { create: vi.fn() },
  };
  const prisma = {
    onlinePayment: { findUnique: vi.fn(), findUniqueOrThrow: vi.fn() },
    $transaction: (run: (db: typeof tx) => unknown) => run(tx),
  };
  const config = { get: () => SECRET };
  const service = new OnlinePaymentsService(prisma as never, config as never);
  const created = () => tx.onlinePayment.create.mock.lastCall![0].data;

  beforeEach(() => {
    vi.clearAllMocks();
    prisma.onlinePayment.findUnique.mockResolvedValue(null);
    // Lần 1: tìm dòng phải thu theo mã; lần 2: khoá dòng.
    tx.$queryRaw.mockResolvedValue([{ id: CHARGE_ID }]);
    tx.feeCharge.findUniqueOrThrow.mockResolvedValue({
      id: CHARGE_ID,
      due: 500_000,
      apartmentCode: '1203',
      ownerName: 'Nguyễn An',
      fee: { type: 'service' },
    });
    tx.feePayment.aggregate.mockResolvedValue({ _sum: { amount: 100_000 } });
    tx.feePayment.create.mockResolvedValue({ id: 'pay-1' });
    tx.onlinePayment.create.mockImplementation(({ data }) =>
      Promise.resolve({
        id: 'op-1',
        receivedAt: new Date(),
        handledAt: null,
        note: null,
        payment: null,
        ...data,
      }),
    );
  });

  it('rejects a missing or wrong signature', async () => {
    await expect(service.receive(payload(), undefined)).rejects.toMatchObject({
      code: 'INVALID_SIGNATURE',
    });
    await expect(
      service.receive(payload(), sign(payload({ amount: 1 }))),
    ).rejects.toMatchObject({ code: 'INVALID_SIGNATURE' });
    expect(tx.onlinePayment.create).not.toHaveBeenCalled();
  });

  it('records a matching transfer as an online payment', async () => {
    const result = await service.receive(payload(), sign(payload()));
    expect(tx.feePayment.create.mock.lastCall![0].data).toMatchObject({
      chargeId: CHARGE_ID,
      amount: 300_000,
      source: 'online',
      collectedById: null,
      payerName: 'Nguyễn An',
    });
    expect(created()).toMatchObject({ status: 'matched', paymentId: 'pay-1' });
    expect(result.reference).toBe('BM1A2B3C4D5E');
  });

  it('queues a transfer above the remaining amount', async () => {
    const body = payload({ amount: 450_000 });
    await service.receive(body, sign(body));
    expect(tx.feePayment.create).not.toHaveBeenCalled();
    expect(created()).toMatchObject({ status: 'unmatched' });
    expect(created().note).toContain('vượt số còn phải thu');
  });

  it('queues a transfer without a reference', async () => {
    const body = payload({ content: 'tien phi thang 12' });
    await service.receive(body, sign(body));
    expect(created()).toMatchObject({
      status: 'unmatched',
      note: 'Nội dung chuyển khoản không có mã đối chiếu.',
    });
  });

  it('returns the stored result when the gateway retries', async () => {
    prisma.onlinePayment.findUnique.mockResolvedValue({
      id: 'op-1',
      externalId: 'GW-1',
      amount: 300_000,
      content: payload().content,
      paidAt: new Date(payload().paidAt),
      receivedAt: new Date(),
      status: 'matched',
      note: null,
      payment: null,
      handledAt: null,
    });
    const result = await service.receive(payload(), sign(payload()));
    expect(result.id).toBe('op-1');
    expect(tx.onlinePayment.create).not.toHaveBeenCalled();
  });
});
