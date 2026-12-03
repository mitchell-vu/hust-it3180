import { HttpStatus } from '@nestjs/common';
import type { z } from 'zod';
import { type CsvLine, parseCsv, toKey } from '../../common/csv/csv.js';
import { AppException } from '../../common/errors/app.exception.js';
import { ErrorCode } from '../../common/errors/error-codes.js';
import { createApartmentSchema } from '../apartments/apartments.schemas.js';
import { createHouseholdSchema } from '../households/households.schemas.js';
import { createResidentSchema } from '../residents/residents.schemas.js';

/** Tối đa số dòng một lần nhập, để một request không giữ transaction quá lâu. */
export const MAX_IMPORT_ROWS = 2000;

const invalidFile = (message: string) =>
  new AppException(ErrorCode.IMPORT_INVALID, message, HttpStatus.BAD_REQUEST);

/** Tên cột chấp nhận (đã qua `toKey`) → trường. */
type Columns<F extends string> = Record<string, F>;

const APARTMENT_COLUMNS: Columns<ApartmentField> = {
  ma_can: 'code',
  ma_can_ho: 'code',
  code: 'code',
  tang: 'floor',
  floor: 'floor',
  dien_tich: 'area',
  dien_tich_m: 'area',
  dien_tich_m2: 'area',
  area: 'area',
  chu_so_huu: 'ownerName',
  owner_name: 'ownerName',
  sdt_chu_so_huu: 'ownerPhone',
  so_dien_thoai: 'ownerPhone',
  sdt: 'ownerPhone',
  owner_phone: 'ownerPhone',
  tinh_trang: 'status',
  trang_thai: 'status',
  status: 'status',
};
type ApartmentField =
  'code' | 'floor' | 'area' | 'ownerName' | 'ownerPhone' | 'status';
export const APARTMENT_LABELS: Record<ApartmentField, string> = {
  code: 'Mã căn',
  floor: 'Tầng',
  area: 'Diện tích',
  ownerName: 'Chủ sở hữu',
  ownerPhone: 'SĐT chủ sở hữu',
  status: 'Tình trạng',
};

const RESIDENT_COLUMNS: Columns<ResidentField> = {
  ma_ho: 'householdCode',
  ma_ho_khau: 'householdCode',
  household_code: 'householdCode',
  ma_can: 'apartmentCode',
  ma_can_ho: 'apartmentCode',
  apartment_code: 'apartmentCode',
  ho_ten: 'name',
  ho_va_ten: 'name',
  name: 'name',
  ngay_sinh: 'birthDate',
  birth_date: 'birthDate',
  gioi_tinh: 'gender',
  gender: 'gender',
  cccd: 'identity',
  cmnd: 'identity',
  cccd_cmnd: 'identity',
  so_dinh_danh: 'identity',
  identity: 'identity',
  sdt: 'phone',
  so_dien_thoai: 'phone',
  phone: 'phone',
  email: 'email',
  quan_he: 'relationship',
  quan_he_voi_chu_ho: 'relationship',
  relationship: 'relationship',
};
type ResidentField =
  | 'householdCode'
  | 'apartmentCode'
  | 'name'
  | 'birthDate'
  | 'gender'
  | 'identity'
  | 'phone'
  | 'email'
  | 'relationship';
export const RESIDENT_LABELS: Record<ResidentField, string> = {
  householdCode: 'Mã hộ',
  apartmentCode: 'Mã căn',
  name: 'Họ tên',
  birthDate: 'Ngày sinh',
  gender: 'Giới tính',
  identity: 'CCCD/CMND',
  phone: 'SĐT',
  email: 'Email',
  relationship: 'Quan hệ với chủ hộ',
};

/** Đọc tệp, ánh xạ tiêu đề sang trường; thiếu cột bắt buộc thì từ chối cả tệp. */
const readTable = <F extends string>(
  csv: string,
  columns: Columns<F>,
  required: F[],
  labels: Record<F, string>,
) => {
  const [header, ...lines] = parseCsv(csv);
  if (!header) throw invalidFile('Tệp không có dữ liệu.');
  const fields = header.cells.map((cell) => columns[toKey(cell)]);
  const missing = required.filter((field) => !fields.includes(field));
  if (missing.length)
    throw invalidFile(
      `Tệp thiếu cột: ${missing.map((field) => labels[field]).join(', ')}. Hãy dùng tệp mẫu.`,
    );
  if (!lines.length) throw invalidFile('Tệp chỉ có dòng tiêu đề.');
  if (lines.length > MAX_IMPORT_ROWS)
    throw invalidFile(`Mỗi lần nhập tối đa ${MAX_IMPORT_ROWS} dòng.`);
  return lines.map(({ line, cells }: CsvLine) => {
    const values = {} as Record<F, string>;
    fields.forEach((field, index) => {
      if (field) values[field] = cells[index] ?? '';
    });
    return { line, values };
  });
};

/** Lỗi của schema → "Cột: thông báo". */
const describeIssues = <F extends string>(
  error: z.ZodError,
  labels: Record<F, string>,
) => {
  const seen = new Set<string>();
  return error.issues.flatMap((issue) => {
    const field = String(issue.path[0] ?? '');
    if (seen.has(field)) return [];
    seen.add(field);
    const label = labels[field as F];
    return [label ? `${label}: ${issue.message}` : issue.message];
  });
};

const number = (value: string) =>
  value === '' ? undefined : Number(value.replace(/\s/g, '').replace(',', '.'));

const APARTMENT_STATUS: Record<string, string> = {
  '': 'vacant',
  dang_o: 'occupied',
  occupied: 'occupied',
  cho_thue: 'rented',
  rented: 'rented',
  trong: 'vacant',
  de_trong: 'vacant',
  vacant: 'vacant',
};

export type ApartmentCandidate = z.infer<typeof createApartmentSchema>;

/** UC-22: mỗi dòng một căn hộ, kiểm tra bằng cùng schema với form thêm căn hộ. */
export const readApartmentRows = (csv: string) =>
  readTable(
    csv,
    APARTMENT_COLUMNS,
    ['code', 'floor', 'area'],
    APARTMENT_LABELS,
  ).map(({ line, values }) => {
    const status =
      APARTMENT_STATUS[toKey(values.status ?? '')] ?? values.status;
    const parsed = createApartmentSchema.safeParse({
      code: values.code,
      floor: number(values.floor),
      area: number(values.area),
      ownerName: values.ownerName ?? '',
      ownerPhone: values.ownerPhone ?? '',
      status,
    });
    return {
      line,
      key: (values.code ?? '').toUpperCase(),
      label: values.ownerName || '',
      data: parsed.success ? parsed.data : undefined,
      errors: parsed.success
        ? []
        : describeIssues(parsed.error, APARTMENT_LABELS),
    };
  });

const GENDERS: Record<string, string> = {
  nam: 'male',
  male: 'male',
  nu: 'female',
  female: 'female',
};

/** "dd/mm/yyyy" hoặc "yyyy-mm-dd" → "yyyy-mm-dd". */
export const toIsoDate = (value: string) => {
  const match = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(value);
  return match
    ? `${match[3]}-${match[2]!.padStart(2, '0')}-${match[1]!.padStart(2, '0')}`
    : value;
};

const residentRowSchema = createResidentSchema.omit({
  householdId: true,
  status: true,
});
export type ResidentCandidate = z.infer<typeof residentRowSchema> & {
  householdCode: string;
  apartmentCode: string;
  isHead: boolean;
};

/** UC-23: mỗi dòng một nhân khẩu, các dòng cùng mã hộ thuộc một hộ khẩu; dòng có quan hệ "Chủ hộ" là chủ hộ. */
export const readResidentRows = (csv: string) =>
  readTable(
    csv,
    RESIDENT_COLUMNS,
    ['householdCode', 'apartmentCode', 'name', 'birthDate', 'gender'],
    RESIDENT_LABELS,
  ).map(({ line, values }) => {
    const errors: string[] = [];
    const code = createHouseholdSchema.shape.code.safeParse(
      values.householdCode,
    );
    if (!code.success)
      errors.push(
        `${RESIDENT_LABELS.householdCode}: ${code.error.issues[0]!.message}`,
      );
    const apartmentCode = (values.apartmentCode ?? '').trim().toUpperCase();
    if (!apartmentCode)
      errors.push(`${RESIDENT_LABELS.apartmentCode}: Nhập mã căn.`);
    const relationship = (values.relationship ?? '').trim();
    const isHead = toKey(relationship) === 'chu_ho';
    const parsed = residentRowSchema.safeParse({
      name: values.name,
      birthDate: toIsoDate(values.birthDate ?? ''),
      gender: GENDERS[toKey(values.gender ?? '')] ?? values.gender,
      identity: values.identity ?? '',
      phone: values.phone ?? '',
      email: values.email ?? '',
      relationship: isHead ? 'Chủ hộ' : relationship,
    });
    if (!parsed.success)
      errors.push(...describeIssues(parsed.error, RESIDENT_LABELS));
    const data: ResidentCandidate | undefined =
      code.success && parsed.success && apartmentCode
        ? { ...parsed.data, householdCode: code.data, apartmentCode, isHead }
        : undefined;
    return {
      line,
      key: code.success ? code.data : (values.householdCode ?? ''),
      label: values.name ?? '',
      data,
      errors,
    };
  });
