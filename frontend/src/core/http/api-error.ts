import { AppError, ValidationError } from "@/core/errors";

/** Lỗi backend trả về: `{ statusCode, code, message, errors? }`. `message` đã là câu tiếng Việt hiển thị được. */
export class ApiError extends AppError {
    readonly status: number;
    readonly code: string;
    readonly fieldErrors?: Record<string, string>;

    constructor(message: string, status: number, code: string, fieldErrors?: Record<string, string>) {
        super(message);
        this.status = status;
        this.code = code;
        this.fieldErrors = fieldErrors;
    }
}

export class NetworkError extends AppError {
    constructor() {
        super("Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.");
    }
}

type ErrorFactory = () => Error;

/**
 * Đổi `ApiError` thành lỗi nghiệp vụ của feature để ViewModel xử lý bằng `instanceof` như trước:
 * - `codes`: mã lỗi backend → lớp lỗi của feature (vd `INVALID_CREDENTIALS` → `InvalidCredentialsError`).
 * - Lỗi có `errors` theo trường → `ValidationError`; `fields` đổi tên trường backend sang tên trường của form.
 * - Còn lại ném nguyên (vẫn là `AppError`, `message` hiển thị được).
 */
export const translateApiError =
    (codes: Partial<Record<string, ErrorFactory>> = {}, fields: Record<string, string> = {}) =>
    (error: unknown): never => {
        if (error instanceof ApiError) {
            const factory = codes[error.code];
            if (factory) throw factory();
            if (error.fieldErrors) {
                throw new ValidationError(Object.fromEntries(Object.entries(error.fieldErrors).map(([field, message]) => [fields[field] ?? field, message])));
            }
        }
        throw error;
    };
