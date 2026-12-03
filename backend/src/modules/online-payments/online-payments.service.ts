import { createHmac, timingSafeEqual } from 'node:crypto';
import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Prisma } from '../../generated/prisma/client.js';
import { lockRow, type Tx } from '../../common/database/transaction.js';
import { AppException } from '../../common/errors/app.exception.js';
import { ErrorCode } from '../../common/errors/error-codes.js';
import { isUniqueViolation } from '../../common/errors/prisma-errors.js';
import type { Env } from '../../config/env.schema.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { findReference } from '../notices/vietqr.js';
import {
  type AssignOnlinePayment,
  type ListOnlinePaymentsQuery,
  type OnlinePaymentResponse,
  signedString,
  type WebhookPayload,
} from './online-payments.schemas.js';

const INCLUDE = {
  payment: {
    include: {
      charge: {
        select: {
          apartmentCode: true,
          feeId: true,
          fee: { select: { name: true, period: true } },
        },
      },
    },
  },
} as const satisfies Prisma.OnlinePaymentInclude;
type OnlinePaymentRow = Prisma.OnlinePaymentGetPayload<{
  include: typeof INCLUDE;
}>;

const toResponse = (row: OnlinePaymentRow): OnlinePaymentResponse => ({
  id: row.id,
  externalId: row.externalId,
  amount: row.amount,
  content: row.content,
  paidAt: row.paidAt.toISOString(),
  receivedAt: row.receivedAt.toISOString(),
  status: row.status,
  note: row.note,
  reference: findReference(row.content) ?? null,
  payment: row.payment && {
    id: row.payment.id,
    receiptNo: row.payment.receiptNo,
    feeId: row.payment.charge.feeId,
    feeName: row.payment.charge.fee.name,
    period: row.payment.charge.fee.period,
    apartmentCode: row.payment.charge.apartmentCode,
  },
  handledAt: row.handledAt?.toISOString() ?? null,
});

const notFound = () =>
  new AppException(
    ErrorCode.ONLINE_PAYMENT_NOT_FOUND,
    'Giao dịch trực tuyến không còn tồn tại.',
    HttpStatus.NOT_FOUND,
  );

/** Kết quả thử ghi một khoản tiền vào một dòng phải thu. */
type RecordResult = { paymentId: string } | { reason: string };

/**
 * Thanh toán trực tuyến (UC-26): cổng thanh toán báo kết quả, hệ thống kiểm tra chữ ký, tìm dòng phải thu theo mã
 * đối chiếu trong nội dung chuyển khoản rồi tự ghi giao dịch nộp tiền với cùng quy tắc như thu tại quầy (UC-11):
 * phí bắt buộc không vượt số còn phải thu. Không khớp thì đưa vào danh sách chờ kế toán xử lý.
 */
@Injectable()
export class OnlinePaymentsService {
  private readonly logger = new Logger('OnlinePayments');

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  /** So khớp chữ ký hex HMAC-SHA256 trong thời gian không đổi. */
  verifySignature(payload: WebhookPayload, signature: string | undefined) {
    const secret = this.config.get('PAYMENT_WEBHOOK_SECRET', { infer: true });
    const expected = secret
      ? createHmac('sha256', secret).update(signedString(payload)).digest()
      : undefined;
    const given = Buffer.from(signature ?? '', 'hex');
    if (
      !expected ||
      given.length !== expected.length ||
      !timingSafeEqual(given, expected)
    ) {
      throw new AppException(
        ErrorCode.INVALID_SIGNATURE,
        'Chữ ký không hợp lệ.',
        HttpStatus.UNAUTHORIZED,
      );
    }
  }

  /** Nhận một kết quả thanh toán. Cổng gửi lại cùng `externalId` thì trả về bản ghi cũ, không ghi trùng. */
  async receive(
    payload: WebhookPayload,
    signature: string | undefined,
  ): Promise<OnlinePaymentResponse> {
    this.verifySignature(payload, signature);
    const existing = await this.prisma.onlinePayment.findUnique({
      where: { externalId: payload.externalId },
      include: INCLUDE,
    });
    if (existing) return toResponse(existing);

    try {
      const row = await this.prisma.$transaction(async (tx) => {
        const paidAt = new Date(payload.paidAt);
        const reference = findReference(payload.content);
        const chargeId =
          reference && (await this.chargeByReference(reference, tx));
        const result: RecordResult = !reference
          ? { reason: 'Nội dung chuyển khoản không có mã đối chiếu.' }
          : !chargeId
            ? { reason: `Không tìm thấy khoản phải thu có mã ${reference}.` }
            : await this.record(
                tx,
                chargeId,
                payload.amount,
                paidAt,
                payload.externalId,
              );
        return tx.onlinePayment.create({
          data: {
            externalId: payload.externalId,
            amount: payload.amount,
            content: payload.content,
            paidAt,
            ...('paymentId' in result
              ? { status: 'matched', paymentId: result.paymentId }
              : { status: 'unmatched', note: result.reason }),
          },
          include: INCLUDE,
        });
      });
      this.logger.log(
        `Giao dịch ${row.externalId}: ${row.status}${row.note ? ` (${row.note})` : ''}`,
      );
      return toResponse(row);
    } catch (error) {
      // Hai lần gửi cùng mã chạy song song: lần sau thua unique, trả về bản ghi của lần trước.
      if (!isUniqueViolation(error)) throw error;
      const row = await this.prisma.onlinePayment.findUniqueOrThrow({
        where: { externalId: payload.externalId },
        include: INCLUDE,
      });
      return toResponse(row);
    }
  }

  async list(query: ListOnlinePaymentsQuery) {
    const rows = await this.prisma.onlinePayment.findMany({
      where: { status: query.status },
      include: INCLUDE,
      orderBy: { receivedAt: 'desc' },
      take: 500,
    });
    return { items: rows.map(toResponse) };
  }

  /** Kế toán gán giao dịch chưa khớp vào đúng căn và đợt thu (vẫn kiểm tra số còn phải thu). */
  async assign(
    id: string,
    input: AssignOnlinePayment,
    actorId: string,
  ): Promise<OnlinePaymentResponse> {
    return this.prisma.$transaction(async (tx) => {
      const row = await this.pending(id, tx);
      const charge = await tx.feeCharge.findUnique({
        where: {
          feeId_apartmentId: {
            feeId: input.feeId,
            apartmentId: input.apartmentId,
          },
        },
      });
      if (!charge)
        throw new AppException(
          ErrorCode.CHARGE_NOT_FOUND,
          'Căn hộ không thuộc đợt thu.',
          HttpStatus.NOT_FOUND,
          { apartmentId: 'Căn hộ không thuộc đợt thu.' },
        );
      const result = await this.record(
        tx,
        charge.id,
        row.amount,
        row.paidAt,
        row.externalId,
      );
      if ('reason' in result)
        throw new AppException(
          ErrorCode.PAYMENT_EXCEEDS_REMAINING,
          result.reason,
          HttpStatus.CONFLICT,
          { apartmentId: result.reason },
        );
      return toResponse(
        await tx.onlinePayment.update({
          where: { id },
          data: {
            status: 'matched',
            paymentId: result.paymentId,
            handledById: actorId,
            handledAt: new Date(),
          },
          include: INCLUDE,
        }),
      );
    });
  }

  /** Kế toán xác nhận đây không phải tiền thu phí (chuyển nhầm…): giữ lại, không ghi vào sổ thu. */
  async ignore(
    id: string,
    note: string | null | undefined,
    actorId: string,
  ): Promise<OnlinePaymentResponse> {
    return this.prisma.$transaction(async (tx) => {
      const row = await this.pending(id, tx);
      return toResponse(
        await tx.onlinePayment.update({
          where: { id: row.id },
          data: {
            status: 'ignored',
            note: note ?? row.note,
            handledById: actorId,
            handledAt: new Date(),
          },
          include: INCLUDE,
        }),
      );
    });
  }

  private async pending(id: string, tx: Tx) {
    const rows = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM online_payments WHERE id = ${id}::uuid FOR UPDATE`;
    if (!rows.length) throw notFound();
    const row = await tx.onlinePayment.findUniqueOrThrow({ where: { id } });
    if (row.status !== 'unmatched')
      throw new AppException(
        ErrorCode.ONLINE_PAYMENT_HANDLED,
        'Giao dịch này đã được xử lý.',
        HttpStatus.CONFLICT,
      );
    return row;
  }

  /** Dòng phải thu có id bắt đầu bằng 10 ký tự hex của mã; trùng tiền tố (rất hiếm) thì coi như không tìm thấy. */
  private async chargeByReference(
    reference: string,
    tx: Tx,
  ): Promise<string | undefined> {
    const prefix = `${reference.slice(2).toLowerCase()}%`;
    const rows = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM fee_charges WHERE replace(id::text, '-', '') LIKE ${prefix} LIMIT 2`;
    return rows.length === 1 ? rows[0]!.id : undefined;
  }

  /** Ghi giao dịch nộp tiền trực tuyến nếu hợp lệ. Khoá dòng phải thu như khi thu tại quầy. */
  private async record(
    tx: Tx,
    chargeId: string,
    amount: number,
    paidAt: Date,
    externalId: string,
  ): Promise<RecordResult> {
    await lockRow(tx, 'fee_charges', chargeId);
    const charge = await tx.feeCharge.findUniqueOrThrow({
      where: { id: chargeId },
      include: { fee: { select: { type: true } } },
    });
    if (charge.fee.type !== 'contribution') {
      const paid = await tx.feePayment.aggregate({
        where: { chargeId, voidedAt: null },
        _sum: { amount: true },
      });
      const remaining = charge.due - (paid._sum.amount ?? 0);
      if (remaining <= 0)
        return { reason: `Căn ${charge.apartmentCode} đã nộp đủ khoản này.` };
      if (amount > remaining)
        return {
          reason: `Số tiền vượt số còn phải thu của căn ${charge.apartmentCode} (${remaining.toLocaleString('vi-VN')} đ).`,
        };
    }
    const payment = await tx.feePayment.create({
      data: {
        chargeId,
        amount,
        paidAt,
        payerName: (charge.ownerName ?? `Căn ${charge.apartmentCode}`).slice(
          0,
          80,
        ),
        note: `Chuyển khoản trực tuyến, mã ${externalId}`.slice(0, 200),
        collectedById: null,
        source: 'online',
      },
    });
    return { paymentId: payment.id };
  }
}
