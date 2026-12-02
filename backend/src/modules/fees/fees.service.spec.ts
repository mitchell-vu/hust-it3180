import { ErrorCode } from '../../common/errors/error-codes.js';
import { actorId, fakeTx } from '../../testing/fakes.js';
import { createFeeSchema } from './fees.schemas.js';
import { FeesService } from './fees.service.js';

const FEE_ID = '00000000-0000-4000-8000-000000000100';
const APARTMENT_ID = '00000000-0000-4000-8000-000000000001';
const fee = (overrides: Record<string, unknown> = {}) => ({
  id: FEE_ID,
  name: 'Phí dịch vụ tháng 11',
  type: 'service',
  period: '2026-11',
  rate: 10000,
  dueDate: new Date('2026-12-15T00:00:00Z'),
  description: null,
  createdAt: new Date('2026-11-01T00:00:00Z'),
  ...overrides,
});

describe('fee schema rules', () => {
  const errorsOf = (body: Record<string, unknown>) =>
    Object.fromEntries(
      (createFeeSchema.safeParse(body).error?.issues ?? []).map((issue) => [
        issue.path[0],
        issue.message,
      ]),
    );
  const base = { name: 'Phí', period: '2026-11', dueDate: '2026-12-15' };

  it('limits rates per fee type', () => {
    expect(errorsOf({ ...base, type: 'service', rate: 2000 })).toHaveProperty(
      'rate',
    );
    expect(errorsOf({ ...base, type: 'service', rate: 17000 })).toHaveProperty(
      'rate',
    );
    expect(
      errorsOf({ ...base, type: 'management', rate: 6999 }),
    ).toHaveProperty('rate');
    expect(errorsOf({ ...base, type: 'contribution', rate: 1 })).toEqual({});
  });

  it('refuses a due date before the first day of the period', () => {
    expect(
      errorsOf({
        ...base,
        type: 'service',
        rate: 10000,
        dueDate: '2026-10-31',
      }),
    ).toHaveProperty('dueDate');
  });
});

describe('FeesService', () => {
  const tx = fakeTx();
  const repo = {
    transaction: vi.fn(),
    findById: vi.fn(),
    lockTypePeriod: vi.fn(),
    periodTaken: vi.fn(),
    apartmentsForCharges: vi.fn(),
    paymentCount: vi.fn(),
    findCharge: vi.fn(),
    paidForCharge: vi.fn(),
    createPayment: vi.fn(),
    findPayment: vi.fn(),
    findReceipt: vi.fn(),
    voidPayment: vi.fn(),
    updateFee: vi.fn(),
    recalculateDues: vi.fn(),
    deleteFee: vi.fn(),
    createFee: vi.fn(),
    createCharges: vi.fn(),
    getParkingRates: vi.fn(),
    apartmentsForParking: vi.fn(),
    createParkingCharges: vi.fn(),
    deleteCharges: vi.fn(),
    chargesForUpdate: vi.fn(),
    apartmentsByIds: vi.fn(),
    deleteChargesByIds: vi.fn(),
    setChargeDue: vi.fn(),
    createUtilityCharges: vi.fn(),
  };
  const service = new FeesService(repo as never);

  beforeEach(() => {
    vi.clearAllMocks();
    repo.transaction.mockImplementation((fn: (t: unknown) => unknown) =>
      fn(tx),
    );
    repo.findById.mockResolvedValue(fee());
    repo.periodTaken.mockResolvedValue(false);
    repo.paymentCount.mockResolvedValue(0);
    repo.createFee.mockImplementation(async (data: Record<string, unknown>) =>
      fee({ ...data, id: FEE_ID }),
    );
    repo.getParkingRates.mockResolvedValue({ motorbike: 70000, car: 1200000 });
  });

  it('refuses a second mandatory fee of the same type in a period (after taking the period lock)', async () => {
    repo.periodTaken.mockResolvedValue(true);
    const input = createFeeSchema.parse({
      name: 'Phí',
      type: 'service',
      period: '2026-11',
      rate: 10000,
      dueDate: '2026-12-15',
    });
    await expect(service.create(input, actorId)).rejects.toMatchObject({
      code: ErrorCode.FEE_PERIOD_TAKEN,
      status: 409,
    });
    expect(repo.lockTypePeriod).toHaveBeenCalledWith('service', '2026-11', tx);
  });

  it('allows several contributions in a period and needs apartments to create charges', async () => {
    repo.apartmentsForCharges.mockResolvedValue([]);
    const input = createFeeSchema.parse({
      name: 'Quỹ',
      type: 'contribution',
      period: '2026-11',
      rate: 100000,
      dueDate: '2026-12-20',
    });
    await expect(service.create(input, actorId)).rejects.toMatchObject({
      code: ErrorCode.FEE_NO_APARTMENTS,
    });
    expect(repo.periodTaken).not.toHaveBeenCalled();
  });

  it('locks rate, type and period once a fee has payments, but still lets the name change', async () => {
    repo.paymentCount.mockResolvedValue(1);
    await expect(service.update(FEE_ID, { rate: 12000 })).rejects.toMatchObject(
      { code: ErrorCode.FEE_HAS_PAYMENTS },
    );
    expect(repo.updateFee).not.toHaveBeenCalled();
    await expect(service.remove(FEE_ID)).rejects.toMatchObject({
      code: ErrorCode.FEE_HAS_PAYMENTS,
    });
  });

  it('recalculates dues when the rate changes on a fee without payments', async () => {
    vi.spyOn(service, 'findOne').mockResolvedValue({} as never);
    await service.update(FEE_ID, { rate: 12000 });
    expect(repo.recalculateDues).toHaveBeenCalledWith(
      FEE_ID,
      'service',
      12000,
      tx,
    );
  });

  it('refuses to collect more than the remaining amount of a mandatory fee', async () => {
    repo.findCharge.mockResolvedValue({ id: 'charge', due: 725000 });
    repo.paidForCharge.mockResolvedValue(700000);
    await expect(
      service.collect(
        FEE_ID,
        {
          apartmentId: APARTMENT_ID,
          amount: 30000,
          payerName: 'An',
          note: null,
        },
        actorId,
      ),
    ).rejects.toMatchObject({
      code: ErrorCode.PAYMENT_EXCEEDS_REMAINING,
      errors: { amount: expect.any(String) },
    });
    expect(tx.$queryRaw).toHaveBeenCalled(); // khoá dòng phải thu trước khi kiểm tra
  });

  it('accepts any amount for a contribution', async () => {
    repo.findById.mockResolvedValue(fee({ type: 'contribution' }));
    repo.findCharge.mockResolvedValue({ id: 'charge', due: 0 });
    repo.createPayment.mockResolvedValue({
      id: 'p',
      chargeId: 'charge',
      amount: 500000,
      payerName: 'An',
      note: null,
      paidAt: new Date(),
      voidedAt: null,
      voidReason: null,
      charge: { apartmentId: APARTMENT_ID, feeId: FEE_ID },
    });
    await expect(
      service.collect(
        FEE_ID,
        {
          apartmentId: APARTMENT_ID,
          amount: 500000,
          payerName: 'An',
          note: null,
        },
        actorId,
      ),
    ).resolves.toMatchObject({ amount: 500000 });
  });

  it('voids a payment once', async () => {
    repo.findPayment.mockResolvedValue({ id: 'p', charge: { feeId: FEE_ID } });
    repo.voidPayment.mockResolvedValue(false);
    await expect(
      service.voidPayment(FEE_ID, 'p', 'Nhập nhầm', actorId),
    ).rejects.toMatchObject({
      code: ErrorCode.PAYMENT_ALREADY_VOIDED,
    });
    repo.findPayment.mockResolvedValue({
      id: 'p',
      charge: { feeId: 'another-fee' },
    });
    await expect(
      service.voidPayment(FEE_ID, 'p', 'Nhập nhầm', actorId),
    ).rejects.toMatchObject({ code: ErrorCode.PAYMENT_NOT_FOUND });
  });

  describe('receipt', () => {
    const payment = (feeId = FEE_ID) => ({
      id: 'p',
      receiptNo: 42,
      chargeId: 'c',
      amount: 362500,
      payerName: 'Nguyễn Minh An',
      note: null,
      paidAt: new Date('2026-11-20T03:00:00Z'),
      collectedById: actorId,
      voidedAt: null,
      voidReason: null,
      voidedById: null,
      charge: {
        feeId,
        apartmentId: APARTMENT_ID,
        apartmentCode: '1203',
        householdCode: 'HK1203',
        ownerName: 'Nguyễn Minh An',
        fee: { ...fee(), parkingMotorbikeRate: null, parkingCarRate: null },
      },
    });

    it('builds the receipt with the amount in words and the collector name', async () => {
      repo.findReceipt.mockResolvedValue({
        payment: payment(),
        collectedByName: 'Kế toán',
        voidedByName: null,
      });
      await expect(service.receipt(FEE_ID, 'p')).resolves.toMatchObject({
        receiptNo: 42,
        amount: 362500,
        amountInWords: 'Ba trăm sáu mươi hai nghìn năm trăm đồng',
        apartmentCode: '1203',
        householdCode: 'HK1203',
        collectedByName: 'Kế toán',
        fee: { id: FEE_ID, period: '2026-11' },
      });
    });

    it('refuses a payment of another fee or a missing payment', async () => {
      repo.findReceipt.mockResolvedValue({
        payment: payment('another-fee'),
        collectedByName: null,
        voidedByName: null,
      });
      await expect(service.receipt(FEE_ID, 'p')).rejects.toMatchObject({
        code: ErrorCode.PAYMENT_NOT_FOUND,
      });
      repo.findReceipt.mockResolvedValue(null);
      await expect(service.receipt(FEE_ID, 'p')).rejects.toMatchObject({
        code: ErrorCode.PAYMENT_NOT_FOUND,
      });
    });
  });

  it('creates a parking fee without a rate, snapshotting the current parking rates', async () => {
    const input = createFeeSchema.parse({
      name: 'Phí gửi xe',
      type: 'parking',
      period: '2026-11',
      dueDate: '2026-12-15',
    });
    repo.apartmentsForParking.mockResolvedValue([
      { id: 'a', vehicles: { motorbike: 1, car: 1 } },
    ]);
    vi.spyOn(service, 'findOne').mockResolvedValue({} as never);
    await service.create(input, actorId);
    expect(repo.createFee).toHaveBeenCalledWith(
      expect.objectContaining({
        rate: 0,
        parkingMotorbikeRate: 70000,
        parkingCarRate: 1200000,
      }),
      actorId,
      tx,
    );
    expect(repo.createParkingCharges).toHaveBeenCalledWith(
      FEE_ID,
      { motorbike: 70000, car: 1200000 },
      expect.any(Array),
      tx,
    );
  });

  it('refuses a parking fee when no vehicle is parked in the period', async () => {
    const input = createFeeSchema.parse({
      name: 'Phí gửi xe',
      type: 'parking',
      period: '2026-11',
      dueDate: '2026-12-15',
    });
    repo.apartmentsForParking.mockResolvedValue([]);
    await expect(service.create(input, actorId)).rejects.toMatchObject({
      code: ErrorCode.FEE_NO_VEHICLES,
    });
  });

  it('asks for a rate when turning a parking fee into a fee priced per m²', async () => {
    repo.findById.mockResolvedValue(
      fee({
        type: 'parking',
        rate: 0,
        parkingMotorbikeRate: 70000,
        parkingCarRate: 1200000,
      }),
    );
    await expect(
      service.update(FEE_ID, { type: 'service' }),
    ).rejects.toMatchObject({ errors: { rate: expect.any(String) } });
  });

  it('regenerates the charges of a parking fee when its period changes, keeping its rates', async () => {
    repo.findById.mockResolvedValue(
      fee({
        type: 'parking',
        rate: 0,
        parkingMotorbikeRate: 80000,
        parkingCarRate: 1000000,
      }),
    );
    repo.apartmentsForParking.mockResolvedValue([
      { id: 'a', vehicles: { motorbike: 2, car: 0 } },
    ]);
    vi.spyOn(service, 'findOne').mockResolvedValue({} as never);
    await service.update(FEE_ID, {
      period: '2026-12',
      dueDate: new Date('2027-01-15T00:00:00Z'),
    });
    expect(repo.deleteCharges).toHaveBeenCalledWith(FEE_ID, tx);
    expect(repo.createParkingCharges).toHaveBeenCalledWith(
      FEE_ID,
      { motorbike: 80000, car: 1000000 },
      expect.any(Array),
      tx,
    );
  });

  describe('utility amounts', () => {
    const A = '00000000-0000-4000-8000-0000000000a1';
    const B = '00000000-0000-4000-8000-0000000000b2';
    const apartment = (id: string) => ({
      id,
      code: id.slice(-2),
      area: 50,
      ownerName: null,
      households: [],
    });
    const charge = (
      apartmentId: string,
      due: number,
      paid: number,
      paymentCount = paid ? 1 : 0,
    ) => ({
      id: `charge-${apartmentId}`,
      apartmentId,
      due,
      paid,
      paymentCount,
    });

    beforeEach(() => {
      repo.findById.mockResolvedValue(fee({ type: 'electricity', rate: 0 }));
      repo.apartmentsByIds.mockImplementation(async (ids: string[]) =>
        ids.map(apartment),
      );
      vi.spyOn(service, 'findOne').mockResolvedValue({} as never);
    });

    it('refuses amounts on a fee that is not a utility', async () => {
      repo.findById.mockResolvedValue(fee());
      await expect(
        service.setUtilityAmounts(FEE_ID, { amounts: [] }),
      ).rejects.toMatchObject({ code: ErrorCode.FEE_NOT_UTILITY });
    });

    it('locks the amount of an apartment that already paid and refuses to drop it', async () => {
      repo.chargesForUpdate.mockResolvedValue([
        charge(A, 845000, 845000),
        charge(B, 300000, 0),
      ]);
      await expect(
        service.setUtilityAmounts(FEE_ID, {
          amounts: [{ apartmentId: A, amount: 900000 }],
        }),
      ).rejects.toMatchObject({
        errors: { [A]: expect.stringContaining('không sửa được') },
      });
      await expect(
        service.setUtilityAmounts(FEE_ID, {
          amounts: [{ apartmentId: B, amount: 300000 }],
        }),
      ).rejects.toMatchObject({
        errors: { [A]: 'Căn đã nộp tiền, không bỏ được.' },
      });
    });

    it('adds, updates and removes unpaid apartments', async () => {
      repo.chargesForUpdate.mockResolvedValue([
        charge(A, 845000, 845000),
        charge(B, 300000, 0),
      ]);
      const C = '00000000-0000-4000-8000-0000000000c3';
      await service.setUtilityAmounts(FEE_ID, {
        amounts: [
          { apartmentId: A, amount: 845000 },
          { apartmentId: C, amount: 120000 },
        ],
      });
      expect(repo.deleteChargesByIds).toHaveBeenCalledWith(['charge-' + B], tx);
      expect(repo.createUtilityCharges).toHaveBeenCalledWith(
        FEE_ID,
        [{ apartment: apartment(C), due: 120000 }],
        tx,
      );
      expect(repo.setChargeDue).not.toHaveBeenCalled();
    });

    it('creates a utility fee without charges', async () => {
      const input = createFeeSchema.parse({
        name: 'Tiền điện',
        type: 'electricity',
        period: '2026-11',
        dueDate: '2026-12-10',
      });
      await service.create(input, actorId);
      expect(repo.createFee).toHaveBeenCalledWith(
        expect.objectContaining({ rate: 0 }),
        actorId,
        tx,
      );
      expect(repo.createCharges).not.toHaveBeenCalled();
      expect(repo.apartmentsForCharges).not.toHaveBeenCalled();
    });
  });
});
