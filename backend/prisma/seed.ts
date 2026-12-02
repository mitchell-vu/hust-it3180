/**
 * Dữ liệu mẫu cho môi trường dev (giống mock của frontend). Chạy lại nhiều lần không sao:
 * upsert theo email / mã căn, không ghi đè dữ liệu đã sửa ngoài seed (trừ mật khẩu mẫu).
 *   npm run db:seed
 */
import 'dotenv/config';
import { PasswordHasher } from '@nestjs/authentication';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import type {
  ApartmentStatus,
  Gender,
  ResidentStatus,
  StayType,
  UserRole,
  UserStatus,
} from '../src/generated/prisma/enums.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});
const hasher = new PasswordHasher();

const users: {
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
  password: string;
}[] = [
  {
    name: 'Quản trị viên',
    email: 'admin@bluemoon.vn',
    phone: '0901234567',
    role: 'admin',
    status: 'active',
    password: 'Admin@123',
  },
  {
    name: 'Nguyễn Văn Quản',
    email: 'quanly@bluemoon.vn',
    phone: '0912345678',
    role: 'manager',
    status: 'active',
    password: 'Manager@123',
  },
  {
    name: 'Trần Thị Thu',
    email: 'ketoan@bluemoon.vn',
    phone: '0987654321',
    role: 'accountant',
    status: 'active',
    password: 'Ketoan@123',
  },
  {
    name: 'Lê Văn Cũ',
    email: 'levancu@bluemoon.vn',
    phone: null,
    role: 'accountant',
    status: 'locked',
    password: 'Levancu@123',
  },
];

const apartments: {
  code: string;
  floor: number;
  area: number;
  ownerName: string | null;
  ownerPhone: string | null;
  status: ApartmentStatus;
}[] = [
  {
    code: '0601',
    floor: 6,
    area: 72.5,
    ownerName: 'Nguyễn Minh An',
    ownerPhone: '0912345601',
    status: 'occupied',
  },
  {
    code: '0802',
    floor: 8,
    area: 85,
    ownerName: 'Trần Mỹ Linh',
    ownerPhone: '0912345602',
    status: 'occupied',
  },
  {
    code: '0904',
    floor: 9,
    area: 68,
    ownerName: 'Lê Hoàng Nam',
    ownerPhone: '0912345604',
    status: 'occupied',
  },
  {
    code: '1102',
    floor: 11,
    area: 91,
    ownerName: 'Phạm Thu Hà',
    ownerPhone: '0912345611',
    status: 'occupied',
  },
  {
    code: '1203',
    floor: 12,
    area: 64,
    ownerName: 'Đặng Văn Hải',
    ownerPhone: '0912345612',
    status: 'rented',
  },
  {
    code: '1401',
    floor: 14,
    area: 76.5,
    ownerName: 'Vũ Quốc Bảo',
    ownerPhone: '0912345614',
    status: 'occupied',
  },
  {
    code: '1603',
    floor: 16,
    area: 59,
    ownerName: 'Đỗ Thanh Mai',
    ownerPhone: '0912345616',
    status: 'occupied',
  },
  {
    code: '1802',
    floor: 18,
    area: 82,
    ownerName: 'Bùi Đức Long',
    ownerPhone: '0912345618',
    status: 'occupied',
  },
  {
    code: '2001',
    floor: 20,
    area: 70,
    ownerName: null,
    ownerPhone: null,
    status: 'vacant',
  },
];

interface SeedResident {
  key: string;
  name: string;
  birthDate: string;
  gender: Gender;
  phone?: string;
  email?: string;
  relationship?: string;
  status?: ResidentStatus;
}

/** Hộ khẩu mẫu: mã căn → thành viên; thành viên đầu tiên là chủ hộ. */
const households: {
  code: string;
  apartmentCode: string;
  members: SeedResident[];
}[] = [
  {
    code: 'HK-001',
    apartmentCode: '0601',
    members: [
      {
        key: 'an',
        name: 'Nguyễn Minh An',
        birthDate: '1986-04-12',
        gender: 'male',
        phone: '0988000001',
        email: 'minhan@gmail.com',
      },
      {
        key: 'han',
        name: 'Nguyễn Gia Hân',
        birthDate: '2015-08-26',
        gender: 'female',
        relationship: 'Con',
      },
    ],
  },
  {
    code: 'HK-002',
    apartmentCode: '0802',
    members: [
      {
        key: 'linh',
        name: 'Trần Mỹ Linh',
        birthDate: '1992-11-09',
        gender: 'female',
        phone: '0988000003',
        email: 'mylinh@gmail.com',
      },
    ],
  },
  {
    code: 'HK-003',
    apartmentCode: '0904',
    members: [
      {
        key: 'nam',
        name: 'Lê Hoàng Nam',
        birthDate: '1984-08-17',
        gender: 'male',
        phone: '0988000004',
      },
      {
        key: 'yen',
        name: 'Lê Hải Yến',
        birthDate: '2012-05-06',
        gender: 'female',
        relationship: 'Con',
      },
    ],
  },
  {
    code: 'HK-004',
    apartmentCode: '1102',
    members: [
      {
        key: 'ha',
        name: 'Phạm Thu Hà',
        birthDate: '1987-07-19',
        gender: 'female',
        phone: '0988000006',
        email: 'thuha@gmail.com',
      },
      {
        key: 'dat',
        name: 'Ngô Thành Đạt',
        birthDate: '1985-11-22',
        gender: 'male',
        relationship: 'Chồng',
      },
    ],
  },
  {
    code: 'HK-005',
    apartmentCode: '1401',
    members: [
      {
        key: 'bao',
        name: 'Vũ Quốc Bảo',
        birthDate: '1990-01-09',
        gender: 'male',
        phone: '0988000008',
      },
    ],
  },
  {
    code: 'HK-006',
    apartmentCode: '1603',
    members: [
      {
        key: 'mai',
        name: 'Đỗ Thanh Mai',
        birthDate: '1993-09-04',
        gender: 'female',
        phone: '0988000009',
      },
      {
        key: 'chau',
        name: 'Đỗ Minh Châu',
        birthDate: '2018-03-21',
        gender: 'female',
        relationship: 'Con',
      },
    ],
  },
  {
    code: 'HK-007',
    apartmentCode: '1802',
    members: [
      {
        key: 'long',
        name: 'Bùi Đức Long',
        birthDate: '1981-06-12',
        gender: 'male',
        phone: '0988000011',
        email: 'duclong@gmail.com',
      },
      {
        key: 'vy',
        name: 'Bùi Khánh Vy',
        birthDate: '2004-10-18',
        gender: 'female',
        relationship: 'Con',
        status: 'moved',
      },
    ],
  },
];

const stays: {
  type: StayType;
  residentKey?: string;
  guestName?: string;
  guestIdentity?: string;
  start: string;
  end: string;
  address: string;
  reason: string;
}[] = [
  {
    type: 'temporary',
    residentKey: 'linh',
    start: '2026-11-15',
    end: '2026-12-15',
    address: 'Căn 0802, BlueMoon',
    reason: 'Ở cùng gia đình',
  },
  {
    type: 'absence',
    residentKey: 'an',
    start: '2026-11-25',
    end: '2026-12-08',
    address: 'Đà Nẵng',
    reason: 'Công tác',
  },
  {
    type: 'absence',
    residentKey: 'nam',
    start: '2026-12-02',
    end: '2026-12-06',
    address: 'Hải Phòng',
    reason: 'Công tác',
  },
  {
    type: 'temporary',
    residentKey: 'dat',
    start: '2026-11-20',
    end: '2026-12-20',
    address: 'Căn 1102, BlueMoon',
    reason: 'Ở cùng gia đình',
  },
  {
    type: 'absence',
    residentKey: 'bao',
    start: '2026-12-05',
    end: '2026-12-12',
    address: 'Huế',
    reason: 'Thăm gia đình',
  },
  {
    type: 'absence',
    residentKey: 'mai',
    start: '2026-11-28',
    end: '2026-12-03',
    address: 'Quảng Ninh',
    reason: 'Công tác',
  },
  {
    type: 'temporary',
    residentKey: 'long',
    start: '2026-11-22',
    end: '2026-12-22',
    address: 'Căn 1802, BlueMoon',
    reason: 'Làm việc theo dự án',
  },
  {
    type: 'temporary',
    guestName: 'Hoàng Văn Tùng',
    guestIdentity: '001095012345',
    start: '2026-11-01',
    end: '2027-04-30',
    address: 'Căn 1203, BlueMoon',
    reason: 'Thuê căn hộ',
  },
];

const day = (value: string) => new Date(`${value}T00:00:00.000Z`);

/** Hộ khẩu đã có thì giữ nguyên (không thêm trùng thành viên); hộ mới thì tạo kèm thành viên và chủ hộ. */
async function seedResidence() {
  const residentIds = new Map<string, string>();
  for (const { code, apartmentCode, members } of households) {
    if (await prisma.household.findUnique({ where: { code } })) continue;
    const apartment = await prisma.apartment.findUniqueOrThrow({
      where: { code: apartmentCode },
    });
    const household = await prisma.household.create({
      data: { code, apartmentId: apartment.id },
    });
    for (const {
      key,
      birthDate,
      phone,
      email,
      relationship,
      status,
      ...member
    } of members) {
      const resident = await prisma.resident.create({
        data: {
          ...member,
          birthDate: day(birthDate),
          phone: phone ?? null,
          email: email ?? null,
          relationship: relationship ?? null,
          status: status ?? 'active',
          householdId: household.id,
        },
      });
      residentIds.set(key, resident.id);
    }
    await prisma.household.update({
      where: { id: household.id },
      data: { headId: residentIds.get(members[0]!.key)! },
    });
  }

  // Chỉ nạp tạm trú / tạm vắng mẫu khi vừa tạo hộ khẩu mẫu (lần seed đầu).
  if (residentIds.size === 0) return 0;
  for (const {
    residentKey,
    guestName,
    guestIdentity,
    start,
    end,
    ...stay
  } of stays) {
    await prisma.stay.create({
      data: {
        ...stay,
        residentId: residentKey ? residentIds.get(residentKey)! : null,
        guestName: guestName ?? null,
        guestIdentity: guestIdentity ?? null,
        startDate: day(start),
        endDate: day(end),
      },
    });
  }
  return stays.length;
}

/* ---------- Thu phí ---------- */

interface SeedPayment {
  apartmentCode: string;
  amount: number;
  at: string;
  payer: string;
  note?: string;
  voided?: { at: string; reason: string };
}

const fees: {
  name: string;
  type:
    | 'service'
    | 'management'
    | 'contribution'
    | 'parking'
    | 'electricity'
    | 'water';
  /** Thu hộ: số tiền từng căn theo mã căn (căn không có = không phát sinh). */
  amounts?: Record<string, number>;
  period: string;
  rate: number;
  dueDate: string;
  description?: string;
  payments: SeedPayment[];
}[] = [
  {
    name: 'Phí dịch vụ tháng 11',
    type: 'service',
    period: '2026-11',
    rate: 10000,
    dueDate: '2026-12-15',
    description: 'Vệ sinh, an ninh và bảo dưỡng khu vực chung.',
    payments: [
      {
        apartmentCode: '0601',
        amount: 725000,
        at: '2026-11-10T02:30:00Z',
        payer: 'Nguyễn Minh An',
      },
      {
        apartmentCode: '0802',
        amount: 300000,
        at: '2026-11-12T03:00:00Z',
        payer: 'Trần Mỹ Linh',
        note: 'Nộp trước một phần',
      },
      {
        apartmentCode: '1102',
        amount: 910000,
        at: '2026-11-13T03:00:00Z',
        payer: 'Ngô Thành Đạt',
      },
      {
        apartmentCode: '1401',
        amount: 450000,
        at: '2026-11-14T03:00:00Z',
        payer: 'Vũ Quốc Bảo',
      },
    ],
  },
  {
    name: 'Phí gửi xe tháng 11',
    type: 'parking',
    period: '2026-11',
    rate: 0,
    dueDate: '2026-12-15',
    description:
      'Xe máy 70.000 đ/tháng, ô tô 1.200.000 đ/tháng theo phương tiện đăng ký.',
    payments: [
      {
        apartmentCode: '0601',
        amount: 1270000,
        at: '2026-11-11T02:30:00Z',
        payer: 'Nguyễn Minh An',
      },
      {
        apartmentCode: '1102',
        amount: 600000,
        at: '2026-11-15T03:00:00Z',
        payer: 'Phạm Thu Hà',
        note: 'Nộp trước phí ô tô một phần',
      },
    ],
  },
  {
    name: 'Tiền điện tháng 11',
    type: 'electricity',
    period: '2026-11',
    rate: 0,
    dueDate: '2026-12-10',
    description: 'Thu hộ EVN Hà Nội theo thông báo tiền điện tháng 11.',
    amounts: {
      '0601': 845000,
      '0802': 612500,
      '1203': 398000,
      '0904': 720300,
      '1102': 1104000,
      '1401': 530000,
      '1603': 467800,
      '1802': 956000,
    },
    payments: [
      {
        apartmentCode: '0601',
        amount: 845000,
        at: '2026-12-01T02:00:00Z',
        payer: 'Nguyễn Minh An',
        note: 'Chuyển khoản',
      },
      {
        apartmentCode: '1802',
        amount: 956000,
        at: '2026-12-01T09:00:00Z',
        payer: 'Bùi Đức Long',
      },
    ],
  },
  {
    name: 'Tiền nước tháng 11',
    type: 'water',
    period: '2026-11',
    rate: 0,
    dueDate: '2026-12-10',
    description: 'Chờ thông báo của Công ty nước sạch, nhập số tiền khi có.',
    payments: [],
  },
  {
    name: 'Phí quản lý tháng 11',
    type: 'management',
    period: '2026-11',
    rate: 7000,
    dueDate: '2026-12-15',
    payments: [],
  },
  {
    name: 'Quỹ vì người nghèo',
    type: 'contribution',
    period: '2026-10',
    rate: 100000,
    dueDate: '2026-10-31',
    description: 'Phối hợp với tổ dân phố, đóng góp tự nguyện.',
    payments: [
      {
        apartmentCode: '0802',
        amount: 150000,
        at: '2026-10-18T07:30:00Z',
        payer: 'Trần Mỹ Linh',
      },
    ],
  },
  {
    name: 'Phí dịch vụ tháng 10',
    type: 'service',
    period: '2026-10',
    rate: 9500,
    dueDate: '2026-11-15',
    payments: [
      {
        apartmentCode: '0904',
        amount: 646000,
        at: '2026-10-12T03:00:00Z',
        payer: 'Lê Hoàng Nam',
      },
      {
        apartmentCode: '0601',
        amount: 688750,
        at: '2026-10-20T03:00:00Z',
        payer: 'Nguyễn Minh An',
      },
      {
        apartmentCode: '1603',
        amount: 500000,
        at: '2026-10-21T03:00:00Z',
        payer: 'Đỗ Thanh Mai',
        voided: { at: '2026-10-21T04:00:00Z', reason: 'Nhập nhầm căn hộ' },
      },
    ],
  },
  {
    name: 'Phí quản lý tháng 10',
    type: 'management',
    period: '2026-10',
    rate: 7000,
    dueDate: '2026-11-15',
    payments: [
      {
        apartmentCode: '1802',
        amount: 574000,
        at: '2026-10-13T03:00:00Z',
        payer: 'Bùi Đức Long',
      },
    ],
  },
  {
    name: 'Quỹ hỗ trợ đồng bào vùng lũ',
    type: 'contribution',
    period: '2026-11',
    rate: 100000,
    dueDate: '2026-12-20',
    description: 'Ủng hộ đồng bào miền Trung bị ảnh hưởng bởi lũ.',
    payments: [
      {
        apartmentCode: '1603',
        amount: 200000,
        at: '2026-11-18T03:00:00Z',
        payer: 'Đỗ Thanh Mai',
      },
    ],
  },
];

/* ---------- Phương tiện ---------- */

const PARKING_RATES = { motorbike: 70000, car: 1200000 };

const vehicles: {
  plate: string;
  type: 'motorbike' | 'car';
  apartmentCode: string;
  owner: string;
  start: string;
  end?: string;
}[] = [
  {
    plate: '29B1-234.56',
    type: 'motorbike',
    apartmentCode: '0601',
    owner: 'Nguyễn Minh An',
    start: '2025-03-01',
  },
  {
    plate: '30H-123.45',
    type: 'car',
    apartmentCode: '0601',
    owner: 'Nguyễn Minh An',
    start: '2025-03-01',
  },
  {
    plate: '29C1-456.78',
    type: 'motorbike',
    apartmentCode: '0802',
    owner: 'Trần Mỹ Linh',
    start: '2025-06-10',
  },
  {
    plate: '29D1-111.22',
    type: 'motorbike',
    apartmentCode: '0904',
    owner: 'Lê Hoàng Nam',
    start: '2024-11-01',
  },
  {
    plate: '29D1-333.44',
    type: 'motorbike',
    apartmentCode: '0904',
    owner: 'Lê Hải Yến',
    start: '2026-11-20',
  },
  {
    plate: '30G-678.90',
    type: 'car',
    apartmentCode: '1102',
    owner: 'Phạm Thu Hà',
    start: '2025-01-15',
  },
  {
    plate: '29E1-555.66',
    type: 'motorbike',
    apartmentCode: '1102',
    owner: 'Ngô Thành Đạt',
    start: '2025-01-15',
  },
  {
    plate: '29F1-777.88',
    type: 'motorbike',
    apartmentCode: '1401',
    owner: 'Vũ Quốc Bảo',
    start: '2024-08-01',
    end: '2026-10-31',
  },
  {
    plate: '30K-246.80',
    type: 'car',
    apartmentCode: '1802',
    owner: 'Bùi Đức Long',
    start: '2025-09-05',
  },
  {
    plate: '29G1-999.00',
    type: 'motorbike',
    apartmentCode: '1203',
    owner: 'Hoàng Văn Tùng',
    start: '2026-11-01',
  },
];

/** Chỉ nạp khi chưa có phương tiện nào. Đơn giá gửi xe mặc định nếu chưa cấu hình. */
async function seedVehicles() {
  await prisma.parkingRate.upsert({
    where: { id: 1 },
    create: { id: 1, ...PARKING_RATES },
    update: {},
  });
  if ((await prisma.vehicle.count()) > 0) return 0;
  for (const { apartmentCode, owner, start, end, plate, type } of vehicles) {
    const apartment = await prisma.apartment.findUniqueOrThrow({
      where: { code: apartmentCode },
    });
    await prisma.vehicle.create({
      data: {
        plate,
        plateKey: plate.toUpperCase().replace(/[\s.-]/g, ''),
        type,
        apartmentId: apartment.id,
        ownerName: owner,
        startDate: day(start),
        endDate: end ? day(end) : null,
      },
    });
  }
  return vehicles.length;
}

/** Phí gửi xe tháng: căn có xe gửi trong kỳ (tròn tháng), số xe × đơn giá. Giống FeesService. */
const parkingCount = (apartmentCode: string, period: string) => {
  const [year, month] = period.split('-').map(Number);
  const first = day(`${period}-01`);
  const last = new Date(Date.UTC(year!, month!, 0));
  const parked = vehicles.filter(
    (vehicle) =>
      vehicle.apartmentCode === apartmentCode &&
      day(vehicle.start) <= last &&
      (!vehicle.end || day(vehicle.end) >= first),
  );
  return {
    motorbike: parked.filter((vehicle) => vehicle.type === 'motorbike').length,
    car: parked.filter((vehicle) => vehicle.type === 'car').length,
  };
};

/** Chỉ nạp khi chưa có đợt thu nào. Số phải thu = m² × đơn giá (làm tròn), giống FeesService. */
async function seedFees() {
  if ((await prisma.fee.count()) > 0) return 0;
  const admin = await prisma.user.findUniqueOrThrow({
    where: { email: 'admin@bluemoon.vn' },
  });
  const apartmentRows = await prisma.apartment.findMany({
    include: {
      households: { select: { code: true }, orderBy: { code: 'asc' }, take: 1 },
    },
  });
  for (const { payments, dueDate, description, amounts, ...fee } of fees) {
    const parking = fee.type === 'parking';
    const created = await prisma.fee.create({
      data: {
        ...fee,
        dueDate: day(dueDate),
        description: description ?? null,
        createdById: admin.id,
        ...(parking && {
          parkingMotorbikeRate: PARKING_RATES.motorbike,
          parkingCarRate: PARKING_RATES.car,
        }),
      },
    });
    const chargeIds = new Map<string, string>();
    for (const apartment of apartmentRows) {
      // Phí gửi xe: chỉ căn có xe gửi trong kỳ.
      const count = parking
        ? parkingCount(apartment.code, fee.period)
        : undefined;
      if (count && !count.motorbike && !count.car) continue;
      // Thu hộ: chỉ căn có số tiền trong thông báo (đợt chưa có thông báo thì chưa có dòng nào).
      const utility = fee.type === 'electricity' || fee.type === 'water';
      const utilityDue = amounts?.[apartment.code];
      if (utility && utilityDue === undefined) continue;
      const charge = await prisma.feeCharge.create({
        data: {
          feeId: created.id,
          apartmentId: apartment.id,
          apartmentCode: apartment.code,
          householdCode: apartment.households[0]?.code ?? null,
          ownerName: apartment.ownerName,
          area: apartment.area,
          due: utility
            ? utilityDue!
            : count
              ? count.motorbike * PARKING_RATES.motorbike +
                count.car * PARKING_RATES.car
              : fee.type === 'contribution'
                ? 0
                : Math.round(apartment.area.toNumber() * fee.rate),
          ...(count && {
            motorbikeCount: count.motorbike,
            carCount: count.car,
          }),
        },
      });
      chargeIds.set(apartment.code, charge.id);
    }
    for (const { apartmentCode, at, payer, note, voided, amount } of payments) {
      await prisma.feePayment.create({
        data: {
          chargeId: chargeIds.get(apartmentCode)!,
          amount,
          payerName: payer,
          note: note ?? null,
          paidAt: new Date(at),
          collectedById: admin.id,
          ...(voided && {
            voidedAt: new Date(voided.at),
            voidReason: voided.reason,
            voidedById: admin.id,
          }),
        },
      });
    }
  }
  return fees.length;
}

async function main() {
  for (const { password, ...user } of users) {
    const passwordHash = await hasher.hash(password);
    await prisma.user.upsert({
      where: { email: user.email },
      create: { ...user, passwordHash },
      update: { passwordHash },
    });
  }
  for (const apartment of apartments) {
    await prisma.apartment.upsert({
      where: { code: apartment.code },
      create: apartment,
      update: {},
    });
  }
  const stayCount = await seedResidence();
  const vehicleCount = await seedVehicles();
  const feeCount = await seedFees();
  console.log(
    `Seeded ${users.length} users, ${apartments.length} apartments, ${households.length} households (new ones only), ${stayCount} stays, ${vehicleCount} vehicles, ${feeCount} fees.`,
  );
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
