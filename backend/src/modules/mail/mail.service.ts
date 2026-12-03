import { Injectable, Logger } from '@nestjs/common';

export interface PasswordResetOtpMail {
  to: string;
  name: string;
  otp: string;
  expiresInMinutes: number;
}

export interface FeeNoticeMail {
  to: string;
  name: string;
  /** notice = thông báo thu phí (UC-17), reminder = nhắc nợ quá hạn (UC-24). */
  kind: 'notice' | 'reminder';
  apartmentCode: string;
  feeName: string;
  period: string;
  dueDate: string;
  remaining: number;
  /** Nội dung chuyển khoản và mã VietQR (nếu đã cấu hình tài khoản nhận). */
  transferContent: string;
  qrPayload: string | null;
}

/**
 * Gửi email. Inject theo lớp trừu tượng này; đổi implementation (SMTP, @nestjs/mail…)
 * trong `MailModule` mà không phải sửa nơi gọi.
 */
export abstract class MailService {
  abstract sendPasswordResetOtp(mail: PasswordResetOtpMail): Promise<void>;
  abstract sendFeeNotice(mail: FeeNoticeMail): Promise<void>;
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

  async sendFeeNotice(mail: FeeNoticeMail): Promise<void> {
    const title =
      mail.kind === 'reminder' ? 'Nhắc nợ quá hạn' : 'Thông báo thu phí';
    this.logger.log(
      `[${title}] To: ${mail.to} (${mail.name}) — Căn ${mail.apartmentCode}, ${mail.feeName} kỳ ${mail.period}: ` +
        `còn phải nộp ${mail.remaining.toLocaleString('vi-VN')} đ, hạn ${mail.dueDate}. ` +
        `Nội dung chuyển khoản: ${mail.transferContent}${mail.qrPayload ? ' (kèm mã VietQR)' : ''}`,
    );
  }
}
