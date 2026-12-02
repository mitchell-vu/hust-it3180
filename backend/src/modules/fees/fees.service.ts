import { HttpStatus, Injectable } from '@nestjs/common';
import type { Prisma } from '../../generated/prisma/client.js';
import { lockRow, type Tx } from '../../common/database/transaction.js';
import {
  AppException,
  type FieldErrors,
  validationFailed,
} from '../../common/errors/app.exception.js';
import { ErrorCode } from '../../common/errors/error-codes.js';
import {
  type Paginated,
  paginate,
} from '../../common/pagination/pagination.js';
import { moneyInWords } from '../../common/money/money-words.js';
import { todayInVietnam } from '../../common/validation/validation.js';
import {
  toFeeBase,
  toFeeDetail,
  toFeeSummary,
  toPaymentResponse,
} from './fees.mapper.js';
import { type FeeData, FeesRepository } from './fees.repository.js';
import {
  type CollectPayment,
  type CreateFee,
  type FeeDetailResponse,
  feeRuleErrors,
  hasNoRate,
  isUtility,
  type UtilityAmounts,
  type ParkingRates,
  type FeeSummaryResponse,
  type ListFeesQuery,
  type PaymentResponse,
  type ReceiptResponse,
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
      ...(search && { id: { in: await this.fees.searchIds(search) } }),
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

  /**
   * Lập đợt và ghi dòng phải thu:
   *  - phí dịch vụ / quản lý / đóng góp: **mọi** căn hộ (kể cả căn chưa có hộ khẩu: chủ sở hữu vẫn đóng phí theo m²);
   *  - phí gửi xe: chỉ căn có phương tiện gửi trong kỳ, theo đơn giá gửi xe hiện hành (chụp lại vào đợt);
   *  - thu hộ điện / nước / internet: chưa có dòng nào, số tiền từng căn nhập sau (`setUtilityAmounts`).
   */
  async create(input: CreateFee, actorId: string): Promise<FeeDetailResponse> {
    return this.fees.transaction(async (tx) => {
      await this.assertPeriodFree(input.type, input.period, undefined, tx);
      const parkingRates =
        input.type === 'parking' ? await this.fees.getParkingRates(tx) : null;
      const fee = await this.fees.createFee(
        {
          name: input.name,
          type: input.type,
          period: input.period,
          rate: hasNoRate(input.type) ? 0 : input.rate!,
          dueDate: input.dueDate,
          description: input.description ?? null,
          parkingMotorbikeRate: parkingRates?.motorbike ?? null,
          parkingCarRate: parkingRates?.car ?? null,
        },
        actorId,
        tx,
      );
      await this.generateCharges(
        fee.id,
        fee.type,
        fee.period,
        fee.rate,
        parkingRates,
        tx,
      );
      return this.findOne(fee.id, tx);
    });
  }

  /**
   * Đợt đã có giao dịch (kể cả đã huỷ) chỉ sửa được tên, hạn nộp, mô tả. Khi chưa có giao dịch:
   * đổi loại (hoặc đổi kỳ của phí gửi xe) thì lập lại danh sách phải thu; đổi đơn giá theo m² thì tính lại.
   */
  async update(id: string, input: UpdateFee): Promise<FeeDetailResponse> {
    return this.fees.transaction(async (tx) => {
      const current = await this.fees.findById(id, tx);
      if (!current) throw feeNotFound();
      const type = input.type ?? current.type;
      const typeChanged = type !== current.type;
      // Đổi từ phí gửi xe sang loại có đơn giá thì phải nhập đơn giá mới (đơn giá cũ = 0).
      const rate = hasNoRate(type)
        ? 0
        : (input.rate ?? (hasNoRate(current.type) ? undefined : current.rate));
      const rules = feeRuleErrors({
        type,
        period: input.period ?? current.period,
        rate,
        dueDate: input.dueDate ?? current.dueDate,
      });
      if (Object.keys(rules).length) throw validationFailed(rules);
      const next: FeeData = {
        name: input.name ?? current.name,
        type,
        period: input.period ?? current.period,
        rate: rate!,
        dueDate: input.dueDate ?? current.dueDate,
        description:
          input.description === undefined
            ? current.description
            : input.description,
      };

      const periodChanged = next.period !== current.period;
      const rateChanged = next.rate !== current.rate;
      if (
        (typeChanged || rateChanged || periodChanged) &&
        (await this.fees.paymentCount(id, tx)) > 0
      ) {
        throw new AppException(
          ErrorCode.FEE_HAS_PAYMENTS,
          'Đợt đã phát sinh thanh toán. Chỉ có thể sửa tên, hạn nộp và mô tả.',
          HttpStatus.CONFLICT,
        );
      }
      if (typeChanged || periodChanged)
        await this.assertPeriodFree(next.type, next.period, id, tx);

      // Thu hộ đổi kỳ: giữ số tiền đã nhập.
      if (typeChanged || (next.type === 'parking' && periodChanged)) {
        // Đổi sang phí gửi xe: lấy đơn giá hiện hành; phí gửi xe đổi kỳ: giữ đơn giá đã chụp.
        const parkingRates =
          next.type !== 'parking'
            ? null
            : typeChanged ||
                current.parkingMotorbikeRate === null ||
                current.parkingCarRate === null
              ? await this.fees.getParkingRates(tx)
              : {
                  motorbike: current.parkingMotorbikeRate,
                  car: current.parkingCarRate,
                };
        next.parkingMotorbikeRate = parkingRates?.motorbike ?? null;
        next.parkingCarRate = parkingRates?.car ?? null;
        await this.fees.updateFee(id, next, tx);
        await this.fees.deleteCharges(id, tx);
        await this.generateCharges(
          id,
          next.type,
          next.period,
          next.rate,
          parkingRates,
          tx,
        );
      } else {
        await this.fees.updateFee(id, next, tx);
        if (rateChanged)
          await this.fees.recalculateDues(id, next.type, next.rate, tx);
      }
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

  /**
   * Thêm vào đợt các căn chưa có dòng phải thu: căn hộ tạo sau khi lập đợt, hoặc (phí gửi xe) căn mới
   * đăng ký xe trong kỳ. Phí gửi xe dùng đơn giá đã chụp của đợt.
   */
  async syncCharges(id: string): Promise<{ added: number }> {
    return this.fees.transaction(async (tx) => {
      const fee = await this.fees.findById(id, tx);
      if (!fee) throw feeNotFound();
      // Thu hộ: không có "căn mới", số tiền từng căn nhập tay.
      if (isUtility(fee.type)) return { added: 0 };
      const charged = await this.fees.chargedApartmentIds(id, tx);
      if (fee.type === 'parking') {
        const apartments = await this.fees.apartmentsForParking(
          fee.period,
          charged,
          tx,
        );
        const rates =
          fee.parkingMotorbikeRate === null || fee.parkingCarRate === null
            ? await this.fees.getParkingRates(tx)
            : { motorbike: fee.parkingMotorbikeRate, car: fee.parkingCarRate };
        return {
          added: apartments.length
            ? await this.fees.createParkingCharges(id, rates, apartments, tx)
            : 0,
        };
      }
      const apartments = await this.fees.apartmentsForCharges(charged, tx);
      return {
        added: apartments.length
          ? await this.fees.createCharges(id, fee, apartments, tx)
          : 0,
      };
    });
  }

  /**
   * Thu hộ (UC-V08 / UC-V09): lưu số tiền từng căn theo thông báo của nhà cung cấp, thay cho danh sách cũ.
   * Căn không có trong danh sách = không phát sinh. Căn đã nộp tiền thì không sửa hay bỏ được số tiền.
   * Lỗi trả về theo id căn hộ (`errors[apartmentId]`).
   */
  async setUtilityAmounts(
    id: string,
    input: UtilityAmounts,
  ): Promise<FeeDetailResponse> {
    return this.fees.transaction(async (tx) => {
      const fee = await this.fees.findById(id, tx);
      if (!fee) throw feeNotFound();
      if (!isUtility(fee.type)) {
        throw new AppException(
          ErrorCode.FEE_NOT_UTILITY,
          'Chỉ nhập số tiền cho khoản thu hộ.',
          HttpStatus.CONFLICT,
        );
      }
      const charges = await this.fees.chargesForUpdate(id, tx);
      const existing = new Map(
        charges.map((charge) => [charge.apartmentId, charge]),
      );
      const amounts = new Map(
        input.amounts.map((item) => [item.apartmentId, item.amount]),
      );
      const apartments = new Map(
        (await this.fees.apartmentsByIds([...amounts.keys()], tx)).map(
          (apartment) => [apartment.id, apartment],
        ),
      );

      const errors: FieldErrors = {};
      for (const [apartmentId, amount] of amounts) {
        const current = existing.get(apartmentId);
        if (!apartments.has(apartmentId))
          errors[apartmentId] = 'Căn hộ không tồn tại.';
        else if (current && current.paid > 0 && amount !== current.due) {
          errors[apartmentId] =
            `Căn đã nộp ${current.paid.toLocaleString('vi-VN')} đ, không sửa được.`;
        }
      }
      for (const charge of charges) {
        // Dòng đã có giao dịch (kể cả đã huỷ) không xoá được: giữ dấu vết thu tiền.
        if (!amounts.has(charge.apartmentId) && charge.paymentCount > 0) {
          errors[charge.apartmentId] =
            charge.paid > 0
              ? 'Căn đã nộp tiền, không bỏ được.'
              : 'Căn đã có giao dịch, không bỏ được.';
        }
      }
      if (Object.keys(errors).length) throw validationFailed(errors);
      if (!amounts.size) {
        throw new AppException(
          ErrorCode.VALIDATION_FAILED,
          'Nhập số tiền cho ít nhất một căn hộ.',
          HttpStatus.BAD_REQUEST,
        );
      }

      await this.fees.deleteChargesByIds(
        charges
          .filter((charge) => !amounts.has(charge.apartmentId))
          .map((charge) => charge.id),
        tx,
      );
      const added: {
        apartment: NonNullable<ReturnType<typeof apartments.get>>;
        due: number;
      }[] = [];
      for (const [apartmentId, due] of amounts) {
        const apartment = apartments.get(apartmentId)!;
        const current = existing.get(apartmentId);
        if (!current) added.push({ apartment, due });
        // Căn đã nộp giữ nguyên dòng (số tiền không đổi); căn khác cập nhật số tiền và thông tin căn hiện tại.
        else if (current.paid === 0 && current.due !== due) {
          await this.fees.setChargeDue(
            current.id,
            {
              due,
              apartmentCode: apartment.code,
              householdCode: apartment.households[0]?.code ?? null,
              ownerName: apartment.ownerName,
              area: apartment.area,
            },
            tx,
          );
        }
      }
      await this.fees.createUtilityCharges(id, added, tx);
      return this.findOne(id, tx);
    });
  }

  getParkingRates(): Promise<ParkingRates> {
    return this.fees.getParkingRates();
  }

  /** Đơn giá mới áp dụng cho các đợt phí gửi xe lập sau đó; đợt đã lập giữ đơn giá lúc lập. */
  saveParkingRates(
    rates: ParkingRates,
    actorId: string,
  ): Promise<ParkingRates> {
    return this.fees.saveParkingRates(rates, actorId);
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

  /** Biên lai của một lần nộp trong đợt `feeId`. Giao dịch đã huỷ vẫn xem được (kèm thông tin huỷ). */
  async receipt(feeId: string, paymentId: string): Promise<ReceiptResponse> {
    const found = await this.fees.findReceipt(paymentId);
    if (found?.payment.charge.feeId !== feeId) {
      throw new AppException(
        ErrorCode.PAYMENT_NOT_FOUND,
        'Giao dịch không còn tồn tại.',
        HttpStatus.NOT_FOUND,
      );
    }
    const { payment, collectedByName, voidedByName } = found;
    const { charge } = payment;
    return {
      ...toPaymentResponse(payment),
      amountInWords: moneyInWords(payment.amount),
      fee: toFeeBase(charge.fee),
      apartmentCode: charge.apartmentCode,
      householdCode: charge.householdCode,
      ownerName: charge.ownerName,
      collectedByName,
      voidedByName,
    };
  }

  /** Lập danh sách phải thu theo loại khoản thu (xem `create`). Không có dòng nào thì không lập được đợt. */
  private async generateCharges(
    feeId: string,
    type: FeeData['type'],
    period: string,
    rate: number,
    parkingRates: ParkingRates | null,
    tx: Tx,
  ) {
    if (isUtility(type)) return;
    if (type === 'parking') {
      const apartments = await this.fees.apartmentsForParking(period, [], tx);
      if (!apartments.length) {
        throw new AppException(
          ErrorCode.FEE_NO_VEHICLES,
          'Chưa có phương tiện gửi trong kỳ này.',
          HttpStatus.CONFLICT,
        );
      }
      await this.fees.createParkingCharges(
        feeId,
        parkingRates!,
        apartments,
        tx,
      );
      return;
    }
    const apartments = await this.fees.apartmentsForCharges([], tx);
    if (!apartments.length) {
      throw new AppException(
        ErrorCode.FEE_NO_APARTMENTS,
        'Cần có căn hộ trước khi lập đợt thu.',
        HttpStatus.CONFLICT,
      );
    }
    await this.fees.createCharges(feeId, { type, rate }, apartments, tx);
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
