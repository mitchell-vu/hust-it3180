import { HttpStatus, StandardSchemaValidationPipe } from '@nestjs/common';
import type { StandardSchemaV1 } from '@standard-schema/spec';
import { z } from 'zod';
import { AppException, type FieldErrors } from '../errors/app.exception.js';
import { ErrorCode } from '../errors/error-codes.js';

const pathKey = (issue: StandardSchemaV1.Issue): string =>
  (issue.path ?? [])
    .map((segment) => (typeof segment === 'object' ? segment.key : segment))
    .join('.') || '_';

/** Gom issue của schema thành lỗi theo trường (giữ lỗi đầu tiên của mỗi trường). */
export const toFieldErrors = (
  issues: readonly StandardSchemaV1.Issue[],
): FieldErrors => {
  const errors: FieldErrors = {};
  for (const issue of issues) {
    errors[pathKey(issue)] ??= issue.message;
  }
  return errors;
};

/** Pipe validate toàn cục: lỗi 400 có `code: VALIDATION_FAILED` và `errors` theo trường. */
export const createValidationPipe = () =>
  new StandardSchemaValidationPipe({
    exceptionFactory: (issues) =>
      new AppException(
        ErrorCode.VALIDATION_FAILED,
        'Dữ liệu không hợp lệ.',
        HttpStatus.BAD_REQUEST,
        toFieldErrors(issues),
      ),
  });

/* ---------- Schema dùng chung ---------- */

export const uuidParamSchema = z.uuid({ error: 'ID không hợp lệ.' });

export const passwordSchema = z
  .string({ error: 'Vui lòng nhập mật khẩu.' })
  .min(8, 'Mật khẩu phải có ít nhất 8 ký tự.')
  .max(128, 'Mật khẩu tối đa 128 ký tự.');

export const emailSchema = z
  .email({ error: 'Email không hợp lệ.' })
  .trim()
  .toLowerCase()
  .max(254);

/** Số điện thoại Việt Nam: 0xxxxxxxxx hoặc +84xxxxxxxxx. */
export const phoneSchema = z
  .string()
  .trim()
  .regex(/^(0|\+84)\d{9,10}$/, 'Số điện thoại không hợp lệ.');

/** Chuỗi tuỳ chọn: chuỗi rỗng coi như không nhập (null). */
export const optionalText = <T extends z.ZodType<string>>(schema: T) =>
  z.union([z.literal('').transform(() => null), z.null(), schema]).optional();
