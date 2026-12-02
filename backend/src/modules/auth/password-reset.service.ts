import { HttpStatus, Injectable } from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import {
  createHash,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from 'node:crypto';
import { UserStatus } from '../../generated/prisma/enums.js';
import { AppException } from '../../common/errors/app.exception.js';
import { ErrorCode } from '../../common/errors/error-codes.js';
import { MailService } from '../mail/mail.service.js';
import { UsersRepository } from '../users/users.repository.js';
import { PasswordResetRepository } from './password-reset.repository.js';

export const OTP_LENGTH = 6;
export const OTP_TTL_MINUTES = 10;
export const OTP_MAX_ATTEMPTS = 5;
export const RESET_TOKEN_TTL_MINUTES = 15;

const sha256 = (value: string) =>
  createHash('sha256').update(value).digest('hex');
/** OTP băm kèm userId để cùng một mã của hai người cho ra hai hash khác nhau. */
const hashOtp = (userId: string, otp: string) => sha256(`${userId}:${otp}`);
const minutesFromNow = (minutes: number) =>
  new Date(Date.now() + minutes * 60_000);

const invalidOtp = () =>
  new AppException(
    ErrorCode.INVALID_OTP,
    'Mã xác thực không đúng hoặc đã hết hạn.',
    HttpStatus.BAD_REQUEST,
  );

/**
 * Quên mật khẩu, 3 bước giống màn hình FE:
 * 1. email → gửi OTP 6 số (hết hạn 10 phút, tối đa 5 lần thử).
 * 2. email + OTP đúng → reset token ngẫu nhiên, dùng một lần, hết hạn 15 phút.
 * 3. reset token + mật khẩu mới → đổi mật khẩu, thu hồi mọi phiên đang đăng nhập.
 * Chỉ lưu hash của OTP và reset token.
 */
@Injectable()
export class PasswordResetService {
  constructor(
    private readonly users: UsersRepository,
    private readonly requests: PasswordResetRepository,
    private readonly mail: MailService,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async requestOtp(email: string): Promise<void> {
    const user = await this.users.findByEmail(email);
    // Hợp đồng với FE: báo rõ email không tồn tại (hệ thống nội bộ BQT, danh sách tài khoản không bí mật).
    if (!user) {
      throw new AppException(
        ErrorCode.ACCOUNT_NOT_FOUND,
        'Không tìm thấy tài khoản với email này.',
        HttpStatus.NOT_FOUND,
        {
          email: 'Không tìm thấy tài khoản với email này.',
        },
      );
    }
    if (user.status === UserStatus.locked) {
      throw new AppException(
        ErrorCode.ACCOUNT_LOCKED,
        'Tài khoản đã bị khoá. Vui lòng liên hệ quản trị viên.',
        HttpStatus.FORBIDDEN,
      );
    }

    const otp = randomInt(0, 10 ** OTP_LENGTH)
      .toString()
      .padStart(OTP_LENGTH, '0');
    await this.requests.createReplacingPending(
      user.id,
      hashOtp(user.id, otp),
      minutesFromNow(OTP_TTL_MINUTES),
    );
    await this.mail.sendPasswordResetOtp({
      to: user.email,
      name: user.name,
      otp,
      expiresInMinutes: OTP_TTL_MINUTES,
    });
  }

  async verifyOtp(
    email: string,
    otp: string,
  ): Promise<{ resetToken: string; expiresIn: number }> {
    const user = await this.users.findByEmail(email);
    const request =
      user && (await this.requests.findPendingOtp(user.id, new Date()));
    if (!user || !request) throw invalidOtp();

    // Tính lượt thử trước khi so sánh: đoán mò tối đa OTP_MAX_ATTEMPTS lần cho mỗi mã.
    if (!(await this.requests.consumeAttempt(request.id, OTP_MAX_ATTEMPTS)))
      throw invalidOtp();

    const expected = Buffer.from(request.otpHash, 'hex');
    const actual = Buffer.from(hashOtp(user.id, otp), 'hex');
    if (!timingSafeEqual(expected, actual)) throw invalidOtp();

    const resetToken = randomBytes(32).toString('base64url');
    const attached = await this.requests.attachResetToken(
      request.id,
      sha256(resetToken),
      minutesFromNow(RESET_TOKEN_TTL_MINUTES),
    );
    if (!attached) throw invalidOtp();
    return { resetToken, expiresIn: RESET_TOKEN_TTL_MINUTES * 60 };
  }

  async resetPassword(resetToken: string, newPassword: string): Promise<void> {
    const passwordHash = await this.passwordHasher.hash(newPassword);
    const userId = await this.requests.redeemResetToken(
      sha256(resetToken),
      passwordHash,
      new Date(),
    );
    if (!userId) {
      throw new AppException(
        ErrorCode.RESET_SESSION_EXPIRED,
        'Phiên đặt lại mật khẩu đã hết hạn. Vui lòng thực hiện lại.',
        HttpStatus.BAD_REQUEST,
      );
    }
    // Ai đang giữ refresh token cũ (kể cả kẻ gian) đều phải đăng nhập lại.
    await this.tokens.revokeAll(userId);
  }
}
