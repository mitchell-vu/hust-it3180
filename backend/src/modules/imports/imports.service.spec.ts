import { ImportsService } from './imports.service.js';

const ACTOR = '00000000-0000-4000-8000-0000000000aa';

describe('ImportsService', () => {
  const tx = {
    apartment: { create: vi.fn() },
    household: { create: vi.fn(), update: vi.fn() },
    resident: { create: vi.fn() },
    residenceChange: { create: vi.fn() },
  };
  const prisma = {
    apartment: { findMany: vi.fn() },
    household: { findMany: vi.fn() },
    resident: { findMany: vi.fn() },
    $transaction: (run: (db: typeof tx) => unknown) => run(tx),
  };
  const service = new ImportsService(prisma as never);

  beforeEach(() => {
    vi.clearAllMocks();
    prisma.apartment.findMany.mockResolvedValue([]);
    prisma.household.findMany.mockResolvedValue([]);
    prisma.resident.findMany.mockResolvedValue([]);
  });

  describe('apartments', () => {
    const csv = [
      'Mã căn;Tầng;Diện tích;Chủ sở hữu;SĐT chủ sở hữu;Tình trạng',
      'a-101;1;65,5;Nguyễn An;0912345678;Đang ở',
      'A-102;1;70;;;',
      'A-101;1;60;;;Trống',
      'A-103;x;-5;;;Đang ở',
      'A-104;1;50;Lê Cúc;;Cho thuê',
    ].join('\n');

    it('validates each row without saving on a dry run', async () => {
      prisma.apartment.findMany.mockResolvedValue([{ code: 'A-104' }]);
      const result = await service.apartments({ csv, dryRun: true }, ACTOR);
      expect(result).toMatchObject({
        total: 5,
        valid: 2,
        invalid: 3,
        created: 0,
      });
      const errors = Object.fromEntries(
        result.rows.map((row) => [row.line, row.errors]),
      );
      expect(errors[2]).toEqual([]);
      expect(errors[3]).toEqual([]);
      expect(errors[4]).toEqual(['Mã căn: trùng với dòng 2.']);
      expect(errors[5]).toEqual(
        expect.arrayContaining([
          expect.stringMatching(/^Tầng: /),
          'Diện tích: Diện tích phải lớn hơn 0.',
        ]),
      );
      expect(errors[6]).toEqual(['Mã căn: A-104 đã có trong hệ thống.']);
      expect(tx.apartment.create).not.toHaveBeenCalled();
    });

    it('saves only the valid rows and records the changes', async () => {
      prisma.apartment.findMany.mockResolvedValue([{ code: 'A-104' }]);
      tx.apartment.create.mockImplementation(({ data }) =>
        Promise.resolve({
          id: data.code,
          ...data,
          area: { toNumber: () => data.area },
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      );
      const result = await service.apartments({ csv, dryRun: false }, ACTOR);
      expect(result.created).toBe(2);
      expect(tx.apartment.create.mock.calls.map(([arg]) => arg.data)).toEqual([
        {
          code: 'A-101',
          floor: 1,
          area: 65.5,
          ownerName: 'Nguyễn An',
          ownerPhone: '0912345678',
          status: 'occupied',
        },
        {
          code: 'A-102',
          floor: 1,
          area: 70,
          ownerName: null,
          ownerPhone: null,
          status: 'vacant',
        },
      ]);
      expect(tx.residenceChange.create).toHaveBeenCalledTimes(2);
    });

    it('rejects a file without the required columns', async () => {
      await expect(
        service.apartments({ csv: 'ma_can\nA-1', dryRun: true }, ACTOR),
      ).rejects.toMatchObject({ code: 'IMPORT_INVALID' });
    });
  });

  describe('households', () => {
    const csv = [
      'ma_ho,ma_can,ho_ten,ngay_sinh,gioi_tinh,cccd,sdt,email,quan_he',
      'HK-10,A-101,Nguyễn An,01/02/1980,Nam,001080000001,,an@example.com,Chủ hộ',
      'HK-10,A-101,Trần Bình,1982-03-04,Nữ,,,,Vợ',
      'HK-11,A-102,Lê Cường,05/06/1990,Nam,001080000001,,,Chủ hộ',
      'HK-12,A-101,Phạm Dung,07/08/1995,Nữ,,,,Con',
    ].join('\n');

    beforeEach(() => {
      prisma.apartment.findMany.mockResolvedValue([
        { id: 'apt-101', code: 'A-101' },
        { id: 'apt-102', code: 'A-102' },
      ]);
    });

    it('checks heads, identities and drops households with errors', async () => {
      const result = await service.households({ csv, dryRun: true }, ACTOR);
      expect(result).toMatchObject({
        total: 4,
        valid: 2,
        invalid: 2,
        households: 1,
      });
      const errors = Object.fromEntries(
        result.rows.map((row) => [row.line, row.errors]),
      );
      expect(errors[2]).toEqual([]);
      expect(errors[3]).toEqual([]);
      expect(errors[4]).toEqual(['CCCD/CMND: trùng với dòng 2.']);
      expect(errors[5]).toEqual([
        'Hộ HK-12: chưa có dòng nào có quan hệ "Chủ hộ".',
      ]);
    });

    it('creates the household, its residents and sets the head', async () => {
      tx.household.create.mockResolvedValue({
        id: 'hh-10',
        code: 'HK-10',
        apartmentId: 'apt-101',
        headId: null,
        apartment: { code: 'A-101' },
        head: null,
        _count: { members: 0 },
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      tx.household.update.mockImplementation(({ data }) =>
        Promise.resolve({
          id: 'hh-10',
          code: 'HK-10',
          apartmentId: 'apt-101',
          headId: data.headId,
          apartment: { code: 'A-101' },
          head: { name: 'Nguyễn An' },
          _count: { members: 2 },
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      );
      tx.resident.create.mockImplementation(({ data }) =>
        Promise.resolve({
          id: `r-${data.name}`,
          ...data,
          household: { code: 'HK-10' },
          headOf: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      );
      const result = await service.households({ csv, dryRun: false }, ACTOR);
      expect(result.created).toBe(2);
      expect(tx.household.create.mock.lastCall![0].data).toEqual({
        code: 'HK-10',
        apartmentId: 'apt-101',
      });
      expect(tx.resident.create.mock.calls[0]![0].data).toMatchObject({
        name: 'Nguyễn An',
        gender: 'male',
        birthDate: new Date('1980-02-01T00:00:00.000Z'),
        relationship: 'Chủ hộ',
        householdId: 'hh-10',
        status: 'active',
      });
      expect(tx.household.update.mock.lastCall![0].data).toEqual({
        headId: 'r-Nguyễn An',
      });
      // Hộ + 2 nhân khẩu + đặt chủ hộ.
      expect(tx.residenceChange.create).toHaveBeenCalledTimes(4);
    });
  });
});
