import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { AppException, type ErrorBody } from '../errors/app.exception.js';
import { ErrorCode } from '../errors/error-codes.js';

const CODE_BY_STATUS: Partial<Record<number, ErrorCode>> = {
  [HttpStatus.BAD_REQUEST]: ErrorCode.VALIDATION_FAILED,
  [HttpStatus.UNAUTHORIZED]: ErrorCode.UNAUTHENTICATED,
  [HttpStatus.FORBIDDEN]: ErrorCode.FORBIDDEN,
  [HttpStatus.NOT_FOUND]: ErrorCode.NOT_FOUND,
  [HttpStatus.TOO_MANY_REQUESTS]: ErrorCode.TOO_MANY_REQUESTS,
};

const DEFAULT_MESSAGES: Partial<Record<ErrorCode, string>> = {
  [ErrorCode.UNAUTHENTICATED]:
    'Phiên đăng nhập không còn hợp lệ. Vui lòng đăng nhập lại.',
  [ErrorCode.FORBIDDEN]: 'Bạn không có quyền thực hiện thao tác này.',
  [ErrorCode.NOT_FOUND]: 'Không tìm thấy tài nguyên.',
  [ErrorCode.TOO_MANY_REQUESTS]:
    'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.',
};

/**
 * Định dạng mọi lỗi thành `{ statusCode, code, message, errors? }`, kể cả 401 của guard
 * xác thực, 403 của @nestjs/authorization và 429 của throttler. Lỗi không lường trước → 500, log một lần ở đây.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const body = this.toBody(exception);
    response.status(body.statusCode).json(body);
  }

  private toBody(exception: unknown): ErrorBody {
    if (exception instanceof AppException) {
      return exception.getResponse() as ErrorBody;
    }

    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const code =
        CODE_BY_STATUS[statusCode] ??
        (statusCode >= 500
          ? ErrorCode.INTERNAL_ERROR
          : ErrorCode.VALIDATION_FAILED);
      const raw = exception.getResponse();
      const rawMessage =
        typeof raw === 'string' ? raw : (raw as { message?: unknown }).message;
      // Thông điệp tiếng Anh mặc định của Nest/guard được thay bằng thông điệp tiếng Việt cho người dùng.
      const message =
        DEFAULT_MESSAGES[code] ??
        (typeof rawMessage === 'string' ? rawMessage : exception.message);
      return { statusCode, code, message };
    }

    this.logger.error(
      exception instanceof Error ? exception.stack : String(exception),
    );
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: ErrorCode.INTERNAL_ERROR,
      message: 'Đã có lỗi xảy ra. Vui lòng thử lại sau.',
    };
  }
}
