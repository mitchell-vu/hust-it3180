import { Prisma } from '../../generated/prisma/client.js';

/** Client trong một interactive transaction (`prisma.$transaction(async (tx) => ...)`). */
export type Tx = Prisma.TransactionClient;

const LOCKABLE = [
  'residents',
  'households',
  'apartments',
  'fee_charges',
] as const;

/**
 * `SELECT … FOR UPDATE` một dòng: các transaction cùng đụng tới dòng này chạy lần lượt, nên những quy tắc
 * "kiểm tra rồi ghi" (chủ hộ phải là thành viên đang cư trú, đăng ký cư trú không chồng ngày…) không bị race.
 */
export const lockRow = async (
  tx: Tx,
  table: (typeof LOCKABLE)[number],
  id: string,
): Promise<void> => {
  await tx.$queryRaw`SELECT 1 FROM ${Prisma.raw(table)} WHERE id = ${id}::uuid FOR UPDATE`;
};
