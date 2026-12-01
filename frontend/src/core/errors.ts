/** Lỗi nghiệp vụ của ứng dụng. `message` luôn là câu thân thiện, có thể hiển thị thẳng cho người dùng. */
export class AppError extends Error {
    constructor(message: string) {
        super(message);
        this.name = new.target.name;
    }
}

/** Dữ liệu nhập không hợp lệ. `fieldErrors` gắn lỗi vào từng trường của form. */
export class ValidationError<TField extends string = string> extends AppError {
    readonly fieldErrors: Partial<Record<TField, string>>;

    constructor(fieldErrors: Partial<Record<TField, string>>) {
        super("Dữ liệu không hợp lệ.");
        this.fieldErrors = fieldErrors;
    }
}

export const DEFAULT_ERROR_MESSAGE = "Đã có lỗi xảy ra. Vui lòng thử lại.";

/** Lấy câu báo lỗi để hiển thị; lỗi không lường trước sẽ dùng câu mặc định. */
export const getErrorMessage = (error: unknown) => (error instanceof AppError ? error.message : DEFAULT_ERROR_MESSAGE);
