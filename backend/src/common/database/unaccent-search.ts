import { Prisma } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';

/** Bảng và cột được phép tìm: định danh SQL cố định trong code, không bao giờ lấy từ input. */
const SEARCHABLE = {
  apartments: ['code', 'owner_name', 'owner_phone'],
  users: ['name', 'email', 'phone'],
  fees: ['name'],
  households: ['code'],
  residents: ['name', 'identity', 'phone'],
  stays: ['guest_name', 'guest_identity', 'address'],
  vehicles: ['plate_key', 'owner_name'],
} as const;

export type SearchableTable = keyof typeof SEARCHABLE;

/** Thoát ký tự đặc biệt của LIKE để "50%" tìm đúng chuỗi "50%". */
const escapeLike = (value: string) =>
  value.replace(/[\\%_]/g, (char) => `\\${char}`);

/**
 * Id các dòng có (mã/tên/SĐT…) chứa `term`, không phân biệt hoa thường và **không dấu**
 * (extension `unaccent`, xem migration `unaccent_search`): "nguyen" khớp "Nguyễn", "do" khớp "Đỗ".
 *
 * Prisma chưa có filter unaccent nên lọc id bằng SQL rồi ghép vào `where: { id: { in } }`,
 * giữ nguyên các filter, sắp xếp và phân trang của Prisma.
 */
export const findIdsByUnaccentSearch = async (
  prisma: PrismaService,
  table: SearchableTable,
  term: string,
): Promise<string[]> => {
  const columns = Prisma.raw(SEARCHABLE[table].join(', '));
  const pattern = `%${escapeLike(term)}%`;
  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id::text AS id FROM ${Prisma.raw(table)}
    WHERE immutable_unaccent(lower(concat_ws(' ', ${columns}))) LIKE immutable_unaccent(lower(${pattern})) ESCAPE '\\'`;
  return rows.map((row) => row.id);
};
