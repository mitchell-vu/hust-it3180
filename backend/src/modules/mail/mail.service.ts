import { Injectable, Logger } from '@nestjs/common';

export interface PasswordResetOtpMail {
  to: string;
  name: string;
  otp: string;
  expiresInMinutes: number;
}

/**
 * Gửi email. Inject theo lớp trừu tượng này; đổi implementation (SMTP, @nestjs/mail…)
 * trong `MailModule` mà không phải sửa nơi gọi.
 */
export abstract class MailService {
  abstract sendPasswordResetOtp(mail: PasswordResetOtpMail): Promise<void>;
}

/** v1.0: chưa có SMTP, in nội dung mail ra log để demo/test. KHÔNG dùng ở production. */
@Injectable()
export class ConsoleMailService extends MailService {
  private readonly logger = new Logger('Mail');

  async sendPasswordResetOtp({
    to,
    name,
    otp,
    expiresInMinutes,
  }: PasswordResetOtpMail): Promise<void> {
    this.logger.log(
      `[Quên mật khẩu] To: ${to} (${name}) — Mã OTP: ${otp} (hết hạn sau ${expiresInMinutes} phút)`,
    );
  }
}
