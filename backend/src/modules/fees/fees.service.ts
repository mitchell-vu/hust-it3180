import { HttpStatus, Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { lockRow, type Tx } from '../../common/database/transaction.js';
import {
  AppException,
  validationFailed,
} from '../../common/errors/app.exception.js';
import { ErrorCode } from '../../common/errors/error-codes.js';
import {
  type Paginated,
  paginate,
} from '../../common/pagination/pagination.js';
import { todayInVietnam } from '../../common/validation/validation.js';
import { toFeeDetail, toFeeSummary, toPaymentResponse } from './fees.mapper.js';
import { type FeeData, FeesRepository } from './fees.repository.js';
import {
  type CollectPayment,
  type CreateFee,
  type FeeDetailResponse,
  feeRuleErrors,
  type FeeSummaryResponse,
  type ListFeesQuery,
  type PaymentResponse,
  type UpdateFee,
} from './fees.schemas.js';

const feeNotFound = () =>
  new AppException(
    ErrorCode.FEE_NOT_FOUND,
    'Đợt thu không còn tồn tại.',
    HttpStatus.NOT_FOUND,
  );

const periodTaken = () =>
  new AppException(
    ErrorCode.FEE_PERIOD_TAKEN,
    'Loại phí này đã có đợt thu trong kỳ.',
    HttpStatus.CONFLICT,
    {
      period: 'Loại phí này đã có đợt thu trong kỳ.',
    },
  );

@Injectable()
export class FeesService {
  constructor(private readonly fees: FeesRepository) {}

  async list(query: ListFeesQuery): Promise<Paginated<FeeSummaryResponse>> {
    const { type, period, search, page, pageSize } = query;
    const where: Prisma.FeeWhereInput = {
      type,
      period,
      ...(search && { name: { contains: search, mode: 'insensitive' } }),
    };
    // Số đợt thu nhỏ (vài đợt mỗi tháng): tính sổ thu cho cả danh sách rồi phân trang trong bộ nhớ.
    const all = (await this.fees.ledger(where, todayInVietnam())).map(
      toFeeSummary,
    );
    return paginate(
      all.slice((page - 1) * pageSize, page * pageSize),
      all.length,
      { page, pageSize },
    );
  }

  async findOne(id: string, db?: Tx): Promise<FeeDetailResponse> {
    const [fee] = await this.fees.ledger({ id }, todayInVietnam(), db);
    if (!fee) throw feeNotFound();
    return toFeeDetail(fee, await this.fees.paymentsOf(id, db));
  }

  /** Lập đợt: ghi một dòng phải thu cho **mọi** căn hộ (kể cả căn chưa có hộ khẩu: chủ sở hữu vẫn đóng phí theo m²). */
  async create(input: CreateFee, actorId: string): Promise<FeeDetailResponse> {
    return this.fees.transaction(async (tx) => {
      await this.assertPeriodFree(input.type, input.period, undefined, tx);
      const apartments = await this.fees.apartmentsForCharges([], tx);
      if (!apartments.length) {
        throw new AppException(
          ErrorCode.FEE_NO_APARTMENTS,
          'Cần có căn hộ trước khi lập đợt thu.',
          HttpStatus.CONFLICT,
        );
      }
      const fee = await this.fees.createFee(
        { ...input, description: input.description ?? null },
        actorId,
        tx,
      );
      await this.fees.createCharges(fee.id, fee, apartments, tx);
      return this.findOne(fee.id, tx);
    });
  }

  /**
   * Đợt đã có giao dịch (kể cả đã huỷ) chỉ sửa được tên, hạn nộp, mô tả. Đổi đơn giá / loại khi chưa có
   * giao dịch thì tính lại số phải thu của mọi căn.
   */
  async update(id: string, input: UpdateFee): Promise<FeeDetailResponse> {
    return this.fees.transaction(async (tx) => {
      const current = await this.fees.findById(id, tx);
      if (!current) throw feeNotFound();
      const next: FeeData = {
        name: input.name ?? current.name,
        type: input.type ?? current.type,
        period: input.period ?? current.period,
        rate: input.rate ?? current.rate,
        dueDate: input.dueDate ?? current.dueDate,
        description:
          input.description === undefined
            ? current.description
            : input.description,
      };
      const errors = feeRuleErrors(next);
      if (Object.keys(errors).length) throw validationFailed(errors);

      const pricingChanged =
        next.type !== current.type || next.rate !== current.rate;
      if (
        (pricingChanged || next.period !== current.period) &&
        (await this.fees.paymentCount(id, tx)) > 0
      ) {
        throw new AppException(
          ErrorCode.FEE_HAS_PAYMENTS,
          'Đợt đã phát sinh thanh toán. Chỉ có thể sửa tên, hạn nộp và mô tả.',
          HttpStatus.CONFLICT,
        );
      }
      if (next.type !== current.type || next.period !== current.period)
        await this.assertPeriodFree(next.type, next.period, id, tx);

      await this.fees.updateFee(id, next, tx);
      if (pricingChanged)
        await this.fees.recalculateDues(id, next.type, next.rate, tx);
      return this.findOne(id, tx);
    });
  }

  async remove(id: string): Promise<void> {
    await this.fees.transaction(async (tx) => {
      if (!(await this.fees.findById(id, tx))) throw feeNotFound();
      if ((await this.fees.paymentCount(id, tx)) > 0) {
        throw new AppException(
          ErrorCode.FEE_HAS_PAYMENTS,
          'Không thể xóa đợt đã phát sinh thanh toán.',
          HttpStatus.CONFLICT,
        );
      }
      await this.fees.deleteFee(id, tx);
    });
  }

  /** Thêm vào đợt các căn hộ được tạo sau khi lập đợt. */
  async syncCharges(id: string): Promise<{ added: number }> {
    return this.fees.transaction(async (tx) => {
      const fee = await this.fees.findById(id, tx);
      if (!fee) throw feeNotFound();
      const apartments = await this.fees.apartmentsForCharges(
        await this.fees.chargedApartmentIds(id, tx),
        tx,
      );
      return {
        added: apartments.length
          ? await this.fees.createCharges(id, fee, apartments, tx)
          : 0,
      };
    });
  }

  /**
   * Ghi nhận một lần nộp. Phí bắt buộc không được nộp vượt số còn phải thu; đóng góp thì nộp bao nhiêu cũng được.
   * Khoá dòng phải thu để hai lần thu cùng lúc cho một căn không cùng lọt qua kiểm tra số còn lại.
   */
  async collect(
    feeId: string,
    input: CollectPayment,
    actorId: string,
  ): Promise<PaymentResponse> {
    return this.fees.transaction(async (tx) => {
      const fee = await this.fees.findById(feeId, tx);
      if (!fee) throw feeNotFound();
      const charge = await this.fees.findCharge(feeId, input.apartmentId, tx);
      if (!charge)
        throw new AppException(
          ErrorCode.CHARGE_NOT_FOUND,
          'Căn hộ không thuộc đợt thu.',
          HttpStatus.NOT_FOUND,
        );
      await lockRow(tx, 'fee_charges', charge.id);

      if (fee.type !== 'contribution') {
        const remaining =
          charge.due - (await this.fees.paidForCharge(charge.id, tx));
        if (input.amount > remaining) {
          throw new AppException(
            ErrorCode.PAYMENT_EXCEEDS_REMAINING,
            'Số tiền vượt quá khoản còn phải thu.',
            HttpStatus.CONFLICT,
            { amount: 'Số tiền vượt quá khoản còn phải thu.' },
          );
        }
      }
      const payment = await this.fees.createPayment(
        {
          chargeId: charge.id,
          amount: input.amount,
          payerName: input.payerName,
          note: input.note ?? null,
          collectedById: actorId,
        },
        tx,
      );
      return toPaymentResponse(payment);
    });
  }

  /** Huỷ giao dịch nhập nhầm: giữ lại kèm lý do, không xoá, không còn tính vào số đã thu. */
  async voidPayment(
    feeId: string,
    paymentId: string,
    reason: string,
    actorId: string,
  ): Promise<PaymentResponse> {
    return this.fees.transaction(async (tx) => {
      const payment = await this.fees.findPayment(paymentId, tx);
      if (payment?.charge.feeId !== feeId) {
        throw new AppException(
          ErrorCode.PAYMENT_NOT_FOUND,
          'Giao dịch không còn tồn tại.',
          HttpStatus.NOT_FOUND,
        );
      }
      if (!(await this.fees.voidPayment(paymentId, reason, actorId, tx))) {
        throw new AppException(
          ErrorCode.PAYMENT_ALREADY_VOIDED,
          'Giao dịch đã được huỷ trước đó.',
          HttpStatus.CONFLICT,
        );
      }
      return toPaymentResponse((await this.fees.findPayment(paymentId, tx))!);
    });
  }

  private async assertPeriodFree(
    type: FeeData['type'],
    period: string,
    excludeId: string | undefined,
    tx: Tx,
  ) {
    // Đóng góp tự nguyện được mở nhiều đợt trong cùng kỳ.
    if (type === 'contribution') return;
    await this.fees.lockTypePeriod(type, period, tx);
    if (await this.fees.periodTaken(type, period, excludeId, tx))
      throw periodTaken();
  }
}
