import { HttpStatus, Injectable } from '@nestjs/common';
import QRCode from 'qrcode';
import type { FeeNoticeStatus } from '../../generated/prisma/enums.js';
import { AppException } from '../../common/errors/app.exception.js';
import { ErrorCode } from '../../common/errors/error-codes.js';
import {
  toDateOnly,
  todayInVietnam,
} from '../../common/validation/validation.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { loadLedger, type LedgerRow } from '../fees/fee-ledger.js';
import { MailService } from '../mail/mail.service.js';
import type {
  FeeNoticesResponse,
  NoticeItem,
  NoticeQuery,
  PaymentSettingsInput,
  PaymentSettingsResponse,
  SendNotices,
  SendNoticesResponse,
} from './notices.schemas.js';
import { transferContent, vietQrPayload } from './vietqr.js';

const SETTINGS_ID = 1;

const feeNotFound = () =>
  new AppException(
    ErrorCode.FEE_NOT_FOUND,
    'Đợt thu không còn tồn tại.',
    HttpStatus.NOT_FOUND,
  );

interface Recipient {
  headName: string | null;
  email: string | null;
}

/**
 * Phiếu thông báo thu phí (UC-18) kèm mã VietQR (UC-25), gửi thông báo (UC-17) và nhắc nợ quá hạn (UC-24).
 * Số phải thu / đã thu lấy từ cùng sổ thu với màn thu phí (`loadLedger`).
 */
@Injectable()
export class NoticesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  async getSettings(): Promise<PaymentSettingsResponse> {
    const settings = await this.prisma.paymentSettings.findUnique({
      where: { id: SETTINGS_ID },
    });
    return (
      settings && {
        bankBin: settings.bankBin,
        bankName: settings.bankName,
        accountNo: settings.accountNo,
        accountName: settings.accountName,
        updatedAt: settings.updatedAt.toISOString(),
      }
    );
  }

  async saveSettings(
    input: PaymentSettingsInput,
    actorId: string,
  ): Promise<PaymentSettingsResponse> {
    const data = { ...input, updatedById: actorId };
    await this.prisma.paymentSettings.upsert({
      where: { id: SETTINGS_ID },
      create: { id: SETTINGS_ID, ...data },
      update: data,
    });
    return this.getSettings();
  }

  async notices(
    feeId: string,
    query: NoticeQuery,
  ): Promise<FeeNoticesResponse> {
    const [fee] = await loadLedger(
      this.prisma,
      { id: feeId },
      todayInVietnam(),
    );
    if (!fee) throw feeNotFound();
    const rows = fee.rows.filter(
      (row) =>
        (!query.apartmentId || row.apartmentId === query.apartmentId) &&
        (!query.unpaidOnly || row.remaining > 0),
    );
    const [bank, recipients, history] = await Promise.all([
      this.getSettings(),
      this.recipients(rows),
      this.history(rows.map((row) => row.chargeId)),
    ]);
    const items = await Promise.all(
      rows.map(async (row): Promise<NoticeItem> => {
        const content = transferContent(row.chargeId, row.apartmentCode);
        const payload =
          bank && row.remaining > 0
            ? vietQrPayload({
                bankBin: bank.bankBin,
                accountNo: bank.accountNo,
                amount: row.remaining,
                content,
              })
            : null;
        return {
          chargeId: row.chargeId,
          apartmentId: row.apartmentId,
          apartmentCode: row.apartmentCode,
          householdCode: row.householdCode,
          ownerName: row.ownerName,
          ...(recipients.get(row.chargeId) ?? { headName: null, email: null }),
          due: row.due,
          paid: row.paid,
          remaining: row.remaining,
          overdue: row.overdue,
          transferContent: content,
          qr:
            payload === null
              ? null
              : {
                  payload,
                  svg: await QRCode.toString(payload, {
                    type: 'svg',
                    errorCorrectionLevel: 'M',
                    margin: 1,
                  }),
                },
          history: history.get(row.chargeId) ?? {
            notices: 0,
            reminders: 0,
            lastSentAt: null,
            lastStatus: null,
          },
        };
      }),
    );
    return {
      fee: {
        id: fee.id,
        name: fee.name,
        type: fee.type,
        period: fee.period,
        dueDate: toDateOnly(fee.dueDate),
      },
      bank,
      items,
    };
  }

  /**
   * Gửi email cho chủ hộ các căn còn phải nộp (nhắc nợ: chỉ căn đã quá hạn). Mỗi căn ghi một dòng `fee_notices`
   * kể cả khi bỏ qua (chưa có email) hay gửi lỗi, để biết đã báo căn nào, bao nhiêu lần.
   */
  async send(
    feeId: string,
    input: SendNotices,
    actorId: string,
  ): Promise<SendNoticesResponse> {
    const { fee, items } = await this.notices(feeId, { unpaidOnly: true });
    const wanted = input.apartmentIds && new Set(input.apartmentIds);
    const targets = items.filter(
      (item) =>
        (!wanted || wanted.has(item.apartmentId)) &&
        (input.kind === 'notice' || item.overdue),
    );
    if (!targets.length) {
      throw new AppException(
        ErrorCode.NOTHING_TO_SEND,
        input.kind === 'reminder'
          ? 'Không có căn nào quá hạn còn nợ trong lựa chọn.'
          : 'Không có căn nào còn phải nộp trong lựa chọn.',
        HttpStatus.CONFLICT,
      );
    }

    const results: SendNoticesResponse['items'] = [];
    for (const item of targets) {
      let status: FeeNoticeStatus = 'sent';
      let error: string | null = null;
      if (!item.email) {
        status = 'skipped';
        error = 'Chủ hộ chưa có email.';
      } else {
        try {
          await this.mail.sendFeeNotice({
            to: item.email,
            name: item.headName ?? item.ownerName ?? item.apartmentCode,
            kind: input.kind,
            apartmentCode: item.apartmentCode,
            feeName: fee.name,
            period: fee.period,
            dueDate: fee.dueDate,
            remaining: item.remaining,
            transferContent: item.transferContent,
            qrPayload: item.qr?.payload ?? null,
          });
        } catch (cause) {
          status = 'failed';
          error = (
            cause instanceof Error ? cause.message : 'Lỗi gửi mail.'
          ).slice(0, 200);
        }
      }
      await this.prisma.feeNotice.create({
        data: {
          chargeId: item.chargeId,
          kind: input.kind,
          status,
          email: item.email,
          remaining: item.remaining,
          error,
          sentById: actorId,
        },
      });
      results.push({
        apartmentCode: item.apartmentCode,
        status,
        email: item.email,
        error,
      });
    }
    const count = (status: FeeNoticeStatus) =>
      results.filter((item) => item.status === status).length;
    return {
      sent: count('sent'),
      skipped: count('skipped'),
      failed: count('failed'),
      items: results,
    };
  }

  /** Chủ hộ của hộ khẩu ghi trên dòng phải thu; căn chưa ghi hộ khẩu thì lấy hộ đầu tiên có chủ hộ của căn. */
  private async recipients(rows: LedgerRow[]): Promise<Map<string, Recipient>> {
    if (!rows.length) return new Map();
    const households = await this.prisma.household.findMany({
      where: { apartmentId: { in: rows.map((row) => row.apartmentId) } },
      select: {
        code: true,
        apartmentId: true,
        head: { select: { name: true, email: true } },
      },
      orderBy: { code: 'asc' },
    });
    return new Map(
      rows.map((row) => {
        const ofApartment = households.filter(
          (household) =>
            household.apartmentId === row.apartmentId && household.head,
        );
        const household =
          ofApartment.find((item) => item.code === row.householdCode) ??
          ofApartment[0];
        return [
          row.chargeId,
          {
            headName: household?.head?.name ?? null,
            email: household?.head?.email ?? null,
          },
        ];
      }),
    );
  }

  private async history(chargeIds: string[]) {
    const notices = chargeIds.length
      ? await this.prisma.feeNotice.findMany({
          where: { chargeId: { in: chargeIds } },
          orderBy: { sentAt: 'asc' },
        })
      : [];
    const byCharge = new Map<string, NoticeItem['history']>();
    for (const notice of notices) {
      const current = byCharge.get(notice.chargeId) ?? {
        notices: 0,
        reminders: 0,
        lastSentAt: null,
        lastStatus: null,
      };
      byCharge.set(notice.chargeId, {
        notices:
          current.notices +
          Number(notice.kind === 'notice' && notice.status === 'sent'),
        reminders:
          current.reminders +
          Number(notice.kind === 'reminder' && notice.status === 'sent'),
        lastSentAt: notice.sentAt.toISOString(),
        lastStatus: notice.status,
      });
    }
    return byCharge;
  }
}
