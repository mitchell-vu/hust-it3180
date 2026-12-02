import { Injectable } from '@nestjs/common';
import type { PasswordResetRequest } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class PasswordResetRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Tạo lượt mới và vô hiệu các lượt cũ chưa dùng của user (chỉ OTP mới nhất có hiệu lực). */
  async createReplacingPending(
    userId: string,
    otpHash: string,
    expiresAt: Date,
  ): Promise<void> {
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.passwordResetRequest.updateMany({
        where: { userId, usedAt: null },
        data: { usedAt: now },
      }),
      this.prisma.passwordResetRequest.create({
        data: { userId, otpHash, expiresAt },
      }),
    ]);
  }

  /** Lượt đang chờ nhập OTP: chưa dùng, chưa đổi ra reset token, chưa hết hạn. */
  findPendingOtp(
    userId: string,
    now: Date,
  ): Promise<PasswordResetRequest | null> {
    return this.prisma.passwordResetRequest.findFirst({
      where: {
        userId,
        usedAt: null,
        resetTokenHash: null,
        expiresAt: { gt: now },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Tăng số lần thử trong một câu UPDATE có điều kiện; false khi đã hết lượt thử. */
  async consumeAttempt(id: string, maxAttempts: number): Promise<boolean> {
    const { count } = await this.prisma.passwordResetRequest.updateMany({
      where: {
        id,
        attempts: { lt: maxAttempts },
        usedAt: null,
        resetTokenHash: null,
      },
      data: { attempts: { increment: 1 } },
    });
    return count === 1;
  }

  /** Gắn reset token cho lượt đã nhập đúng OTP. false nếu lượt đó vừa bị dùng bởi request khác. */
  async attachResetToken(
    id: string,
    resetTokenHash: string,
    resetTokenExpiresAt: Date,
  ): Promise<boolean> {
    const { count } = await this.prisma.passwordResetRequest.updateMany({
      where: { id, usedAt: null, resetTokenHash: null },
      data: { resetTokenHash, resetTokenExpiresAt },
    });
    return count === 1;
  }

  /**
   * Dùng reset token (một lần) và đặt mật khẩu mới trong cùng transaction.
   * Trả về userId, hoặc null khi token không tồn tại / đã dùng / hết hạn.
   */
  async redeemResetToken(
    resetTokenHash: string,
    passwordHash: string,
    now: Date,
  ): Promise<string | null> {
    return this.prisma.$transaction(async (tx) => {
      const request = await tx.passwordResetRequest.findUnique({
        where: { resetTokenHash },
      });
      if (
        !request ||
        request.usedAt ||
        !request.resetTokenExpiresAt ||
        request.resetTokenExpiresAt <= now
      )
        return null;
      const { count } = await tx.passwordResetRequest.updateMany({
        where: { id: request.id, usedAt: null },
        data: { usedAt: now },
      });
      if (count !== 1) return null;
      await tx.user.update({
        where: { id: request.userId },
        data: { passwordHash },
      });
      return request.userId;
    });
  }
}
