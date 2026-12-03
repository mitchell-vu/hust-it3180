import { NoticesService } from './notices.service.js';

const FEE_ID = '00000000-0000-4000-8000-000000000100';
const charge = (n: number, due: number) => ({
  id: `00000000-0000-4000-8000-00000000000${n}`,
  feeId: FEE_ID,
  apartmentId: `00000000-0000-4000-8000-00000000010${n}`,
  apartmentCode: `10${n}`,
  householdCode: `HK${n}`,
  ownerName: null,
  area: { toNumber: () => 50 },
  due,
  motorbikeCount: null,
  carCount: null,
  createdAt: new Date(),
});

describe('NoticesService', () => {
  const prisma = {
    fee: { findMany: vi.fn() },
    feePayment: { groupBy: vi.fn() },
    paymentSettings: { findUnique: vi.fn() },
    household: { findMany: vi.fn() },
    feeNotice: { findMany: vi.fn(), create: vi.fn() },
  };
  const mail = { sendFeeNotice: vi.fn(), sendPasswordResetOtp: vi.fn() };
  const service = new NoticesService(prisma as never, mail as never);

  beforeEach(() => {
    vi.clearAllMocks();
    prisma.fee.findMany.mockResolvedValue([
      {
        id: FEE_ID,
        name: 'Phí dịch vụ',
        type: 'service',
        period: '2026-11',
        rate: 7000,
        parkingMotorbikeRate: null,
        parkingCarRate: null,
        // Đã quá hạn so với hôm nay.
        dueDate: new Date('2026-11-15T00:00:00Z'),
        description: null,
        createdAt: new Date(),
        charges: [charge(1, 350_000), charge(2, 350_000), charge(3, 350_000)],
      },
    ]);
    // Căn 3 đã nộp đủ.
    prisma.feePayment.groupBy.mockImplementation(({ _sum }) =>
      Promise.resolve(
        _sum
          ? [{ chargeId: charge(3, 0).id, _sum: { amount: 350_000 } }]
          : [{ chargeId: charge(3, 0).id, _count: { _all: 1 } }],
      ),
    );
    prisma.paymentSettings.findUnique.mockResolvedValue({
      bankBin: '970436',
      bankName: 'Vietcombank',
      accountNo: '0011001234567',
      accountName: 'BQT BLUEMOON',
      updatedAt: new Date(),
    });
    // Căn 1 có email chủ hộ, căn 2 chưa có.
    prisma.household.findMany.mockResolvedValue([
      {
        code: 'HK1',
        apartmentId: charge(1, 0).apartmentId,
        head: { name: 'Nguyễn An', email: 'an@example.com' },
      },
      {
        code: 'HK2',
        apartmentId: charge(2, 0).apartmentId,
        head: { name: 'Trần Bình', email: null },
      },
    ]);
    prisma.feeNotice.findMany.mockResolvedValue([]);
  });

  it('lists unpaid apartments with a VietQR code for the remaining amount', async () => {
    const result = await service.notices(FEE_ID, { unpaidOnly: true });
    expect(result.items.map((item) => item.apartmentCode)).toEqual([
      '101',
      '102',
    ]);
    const [first] = result.items;
    expect(first).toMatchObject({
      headName: 'Nguyễn An',
      email: 'an@example.com',
      remaining: 350_000,
      overdue: true,
      transferContent: 'BM0000000000 101',
    });
    expect(first!.qr!.payload).toContain('5406350000');
    expect(first!.qr!.svg.startsWith('<svg')).toBe(true);
  });

  it('records sent and skipped notices per apartment', async () => {
    const result = await service.send(FEE_ID, { kind: 'reminder' }, 'u1');
    expect(result).toMatchObject({ sent: 1, skipped: 1, failed: 0 });
    expect(mail.sendFeeNotice).toHaveBeenCalledTimes(1);
    expect(mail.sendFeeNotice.mock.lastCall![0]).toMatchObject({
      to: 'an@example.com',
      kind: 'reminder',
      remaining: 350_000,
    });
    expect(
      prisma.feeNotice.create.mock.calls.map(([arg]) => arg.data.status),
    ).toEqual(['sent', 'skipped']);
  });

  it('keeps going when one mail fails', async () => {
    mail.sendFeeNotice.mockRejectedValueOnce(new Error('SMTP down'));
    const result = await service.send(FEE_ID, { kind: 'notice' }, 'u1');
    expect(result.items[0]).toMatchObject({
      status: 'failed',
      error: 'SMTP down',
    });
  });

  it('refuses when nothing is left to send', async () => {
    await expect(
      service.send(
        FEE_ID,
        { kind: 'notice', apartmentIds: [charge(3, 0).apartmentId] },
        'u1',
      ),
    ).rejects.toMatchObject({ code: 'NOTHING_TO_SEND' });
  });
});
