import { Prisma } from '../../generated/prisma/client.js';

/** Vi phạm ràng buộc unique (P2002). Insert rồi bắt lỗi này thay vì "đọc trước rồi ghi" (bị race). */
export const isUniqueViolation = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === 'P2002';

/** Bản ghi cần update/delete không tồn tại (P2025). */
export const isRecordNotFound = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === 'P2025';

/** Vi phạm khoá ngoại (P2003): xoá dòng còn được tham chiếu (ON DELETE RESTRICT) hoặc trỏ tới dòng không tồn tại. */
export const isForeignKeyViolation = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === 'P2003';
