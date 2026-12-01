export const LOGIN_PATH = "/login";
export const FORGOT_PASSWORD_PATH = "/forgot-password";

/** State truyền qua router giữa các màn xác thực. */
export interface AuthRouteState {
    /** Trang người dùng định vào trước khi bị chuyển về /login. */
    from?: string;
    /** Email điền sẵn (login ↔ quên mật khẩu). */
    email?: string;
    /** Vừa đặt lại mật khẩu thành công. */
    passwordReset?: boolean;
}
