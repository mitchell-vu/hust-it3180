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
  console.log(`Seeded ${users.length} users, ${apartments.length} apartments.`);
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
