import { HttpException, HttpStatus } from '@nestjs/common';
import { ErrorCode } from './error-codes.js';

/** Lỗi theo từng trường: `{ email: 'Email không hợp lệ.' }`. */
export type FieldErrors = Record<string, string>;

export interface ErrorBody {
  statusCode: number;
  code: ErrorCode;
  message: string;
  errors?: FieldErrors;
}

/** Lỗi nghiệp vụ có mã: service ném, global filter định dạng body. */
export class AppException extends HttpException {
  constructor(
    readonly code: ErrorCode,
    message: string,
    status: HttpStatus,
    readonly errors?: FieldErrors,
  ) {
    super(
      {
        statusCode: status,
        code,
        message,
        ...(errors && { errors }),
      } satisfies ErrorBody,
      status,
    );
  }
}

/** 400 VALIDATION_FAILED với lỗi theo trường, cho các quy tắc cần dữ liệu trong DB (không kiểm tra được bằng schema). */
export const validationFailed = (errors: FieldErrors) =>
  new AppException(
    ErrorCode.VALIDATION_FAILED,
    'Dữ liệu không hợp lệ.',
    HttpStatus.BAD_REQUEST,
    errors,
  );
