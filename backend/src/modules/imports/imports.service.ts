import { Injectable } from '@nestjs/common';
import type { Tx } from '../../common/database/transaction.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { toApartmentResponse } from '../apartments/apartments.mapper.js';
import { toHouseholdResponse } from '../households/households.mapper.js';
import { HOUSEHOLD_INCLUDE } from '../households/households.repository.js';
import { recordResidenceChange } from '../residence-changes/residence-changes.repository.js';
import { toResidentResponse } from '../residents/residents.mapper.js';
import { RESIDENT_INCLUDE } from '../residents/residents.repository.js';
import {
  type ApartmentCandidate,
  readApartmentRows,
  readResidentRows,
  type ResidentCandidate,
} from './import-rows.js';
import type { ImportRequest, ImportResult } from './imports.schemas.js';

interface Checked<T> {
  line: number;
  key: string;
  label: string;
  data: T | undefined;
  errors: string[];
}

const toRows = <T>(rows: Checked<T>[]) =>
  rows.map(({ line, key, label, errors }) => ({ line, key, label, errors }));

/**
 * Nhập căn hộ (UC-22) và hộ khẩu kèm nhân khẩu (UC-23) từ tệp CSV.
 * Mọi lần gọi đều kiểm tra từng dòng (cùng quy tắc với form nhập tay, cộng trùng mã trong tệp / trong hệ thống);
 * `dryRun: false` thì lưu các dòng (hộ) hợp lệ trong một transaction và ghi lịch sử biến động như khi thêm tay.
 */
@Injectable()
export class ImportsService {
  constructor(private readonly prisma: PrismaService) {}

  async apartments(
    input: ImportRequest,
    actorId: string,
  ): Promise<ImportResult> {
    const rows = readApartmentRows(input.csv);
    const codes = rows.flatMap((row) => (row.data ? [row.data.code] : []));
    const existing = new Set(
      (
        await this.prisma.apartment.findMany({
          where: { code: { in: codes } },
          select: { code: true },
        })
      ).map((item) => item.code),
    );
    const firstLine = new Map<string, number>();
    for (const row of rows) {
      if (!row.data) continue;
      const { code } = row.data;
      if (existing.has(code))
        row.errors.push(`Mã căn: ${code} đã có trong hệ thống.`);
      else if (firstLine.has(code))
        row.errors.push(`Mã căn: trùng với dòng ${firstLine.get(code)}.`);
      else firstLine.set(code, row.line);
    }
    const valid = rows.filter((row) => row.data && !row.errors.length);

    if (!input.dryRun && valid.length) {
      await this.prisma.$transaction(async (tx) => {
        for (const row of valid) {
          const created = await tx.apartment.create({
            data: row.data as ApartmentCandidate,
          });
          await recordResidenceChange(tx, {
            kind: 'apartments',
            recordId: created.id,
            actorId,
            after: toApartmentResponse(created),
          });
        }
      });
    }
    return {
      dryRun: input.dryRun,
      total: rows.length,
      valid: valid.length,
      invalid: rows.length - valid.length,
      created: input.dryRun ? 0 : valid.length,
      households: null,
      rows: toRows(rows),
    };
  }

  async households(
    input: ImportRequest,
    actorId: string,
  ): Promise<ImportResult> {
    const rows = readResidentRows(input.csv);
    const parsed = rows.flatMap((row) => (row.data ? [row.data] : []));
    const [households, apartments, identities] = await Promise.all([
      this.prisma.household.findMany({
        where: { code: { in: parsed.map((item) => item.householdCode) } },
        select: { code: true },
      }),
      this.prisma.apartment.findMany({
        where: { code: { in: parsed.map((item) => item.apartmentCode) } },
        select: { id: true, code: true },
      }),
      this.prisma.resident.findMany({
        where: {
          identity: {
            in: parsed.flatMap((item) =>
              item.identity ? [item.identity] : [],
            ),
          },
        },
        select: { identity: true },
      }),
    ]);
    const takenHouseholds = new Set(households.map((item) => item.code));
    const apartmentIds = new Map(
      apartments.map((item) => [item.code, item.id]),
    );
    const takenIdentities = new Set(identities.map((item) => item.identity));

    // Kiểm tra từng dòng với hệ thống và với các dòng trước trong tệp.
    const identityLine = new Map<string, number>();
    for (const row of rows) {
      const data = row.data;
      if (!data) continue;
      if (!apartmentIds.has(data.apartmentCode))
        row.errors.push(
          `Mã căn: ${data.apartmentCode} chưa có trong hệ thống.`,
        );
      if (data.identity) {
        if (takenIdentities.has(data.identity))
          row.errors.push('CCCD/CMND: đã có nhân khẩu dùng số này.');
        else if (identityLine.has(data.identity))
          row.errors.push(
            `CCCD/CMND: trùng với dòng ${identityLine.get(data.identity)}.`,
          );
        else identityLine.set(data.identity, row.line);
      }
    }

    // Kiểm tra theo hộ: mã hộ mới, cùng một căn, đúng một chủ hộ. Hộ có dòng lỗi thì bỏ cả hộ.
    const groups = new Map<string, Checked<ResidentCandidate>[]>();
    for (const row of rows) {
      if (!row.key) continue;
      groups.set(row.key, [...(groups.get(row.key) ?? []), row]);
    }
    const validGroups: Checked<ResidentCandidate>[][] = [];
    for (const [code, members] of groups) {
      const problems: string[] = [];
      if (takenHouseholds.has(code))
        problems.push(`Hộ ${code} đã có trong hệ thống.`);
      const apartmentCodes = new Set(
        members.flatMap((row) => (row.data ? [row.data.apartmentCode] : [])),
      );
      if (apartmentCodes.size > 1)
        problems.push(`Hộ ${code}: các dòng ghi khác mã căn.`);
      const heads = members.filter((row) => row.data?.isHead).length;
      if (heads !== 1)
        problems.push(
          heads
            ? `Hộ ${code}: có ${heads} chủ hộ, chỉ được một.`
            : `Hộ ${code}: chưa có dòng nào có quan hệ "Chủ hộ".`,
        );
      for (const row of members) row.errors.push(...problems);
      const broken = members.some((row) => row.errors.length || !row.data);
      if (broken) {
        for (const row of members)
          if (!row.errors.length)
            row.errors.push(`Hộ ${code} có dòng lỗi nên chưa nhập được.`);
      } else validGroups.push(members);
    }
    const validRows = validGroups.flat().length;

    if (!input.dryRun && validGroups.length) {
      await this.prisma.$transaction(async (tx) => {
        for (const members of validGroups)
          await this.createHousehold(tx, members, apartmentIds, actorId);
      });
    }
    return {
      dryRun: input.dryRun,
      total: rows.length,
      valid: validRows,
      invalid: rows.length - validRows,
      created: input.dryRun ? 0 : validRows,
      households: validGroups.length,
      rows: toRows(rows),
    };
  }

  /** Tạo hộ (chưa có chủ hộ), thêm từng nhân khẩu, rồi đặt chủ hộ: cùng thứ tự với thao tác tay. */
  private async createHousehold(
    tx: Tx,
    members: Checked<ResidentCandidate>[],
    apartmentIds: Map<string, string>,
    actorId: string,
  ) {
    const first = members[0]!.data!;
    const household = await tx.household.create({
      data: {
        code: first.householdCode,
        apartmentId: apartmentIds.get(first.apartmentCode)!,
      },
      include: HOUSEHOLD_INCLUDE,
    });
    await recordResidenceChange(tx, {
      kind: 'households',
      recordId: household.id,
      actorId,
      after: toHouseholdResponse(household),
    });
    let headId = '';
    for (const { data } of members) {
      const {
        householdCode: _code,
        apartmentCode: _apartment,
        isHead,
        ...fields
      } = data!;
      const resident = await tx.resident.create({
        data: { ...fields, householdId: household.id, status: 'active' },
        include: RESIDENT_INCLUDE,
      });
      if (isHead) headId = resident.id;
      await recordResidenceChange(tx, {
        kind: 'residents',
        recordId: resident.id,
        actorId,
        after: toResidentResponse(resident),
      });
    }
    const withHead = await tx.household.update({
      where: { id: household.id },
      data: { headId },
      include: HOUSEHOLD_INCLUDE,
    });
    await recordResidenceChange(tx, {
      kind: 'households',
      recordId: household.id,
      actorId,
      before: toHouseholdResponse(household),
      after: toHouseholdResponse(withHead),
    });
  }
}
