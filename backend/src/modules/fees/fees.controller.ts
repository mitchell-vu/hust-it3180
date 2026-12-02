import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { uuidParamSchema } from '../../common/validation/validation.js';
import type { AuthUser } from '../users/users.types.js';
import { FeePolicy } from './fees.policy.js';
import {
  type CollectPayment,
  collectPaymentSchema,
  type CreateFee,
  createFeeSchema,
  feeDetailResponseSchema,
  feeListResponseSchema,
  type ListFeesQuery,
  listFeesQuerySchema,
  paymentResponseSchema,
  receiptResponseSchema,
  syncChargesResponseSchema,
  type UpdateFee,
  updateFeeSchema,
  type UtilityAmounts,
  utilityAmountsSchema,
  type VoidPayment,
  voidPaymentSchema,
} from './fees.schemas.js';
import { FeesService } from './fees.service.js';

@ApiTags('Fees')
@ApiBearerAuth()
@Can(FeePolicy, 'manage')
@Controller('fees')
export class FeesController {
  constructor(private readonly fees: FeesService) {}

  @Get()
  @ApiOperation({
    summary:
      'Danh sách đợt thu (lọc theo loại, kỳ, tên) kèm số liệu tổng hợp: phải thu, đã thu, còn lại, quá hạn',
  })
  @ApiOkResponse({ standardSchema: feeListResponseSchema })
  list(@Query({ schema: listFeesQuerySchema }) query: ListFeesQuery) {
    return this.fees.list(query);
  }

  @Get(':id')
  @ApiOperation({
    summary:
      'Chi tiết đợt thu: số phải thu / đã thu của từng căn và các giao dịch',
  })
  @ApiOkResponse({ standardSchema: feeDetailResponseSchema })
  findOne(@Param('id', { schema: uuidParamSchema }) id: string) {
    return this.fees.findOne(id);
  }

  @Post()
  @ApiOperation({
    summary:
      'Lập đợt thu: ghi số phải thu cho mọi căn hộ (phí bắt buộc = m² × đơn giá, làm tròn đến đồng)',
  })
  @ApiCreatedResponse({ standardSchema: feeDetailResponseSchema })
  create(
    @CurrentUser() actor: AuthUser,
    @Body({ schema: createFeeSchema }) body: CreateFee,
  ) {
    return this.fees.create(body, actor.id);
  }

  @Patch(':id')
  @ApiOperation({
    summary:
      'Sửa đợt thu. Đã có giao dịch thì chỉ sửa được tên, hạn nộp, mô tả',
  })
  @ApiOkResponse({ standardSchema: feeDetailResponseSchema })
  update(
    @Param('id', { schema: uuidParamSchema }) id: string,
    @Body({ schema: updateFeeSchema }) body: UpdateFee,
  ) {
    return this.fees.update(id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Xoá đợt thu (409 nếu đã có giao dịch)' })
  @ApiNoContentResponse()
  async remove(@Param('id', { schema: uuidParamSchema }) id: string) {
    await this.fees.remove(id);
  }

  @Post(':id/charges/sync')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Bổ sung vào đợt các căn hộ được thêm sau khi lập đợt',
  })
  @ApiOkResponse({ standardSchema: syncChargesResponseSchema })
  syncCharges(@Param('id', { schema: uuidParamSchema }) id: string) {
    return this.fees.syncCharges(id);
  }

  @Put(':id/charges')
  @ApiOperation({
    summary:
      'Thu hộ điện / nước / internet: lưu số tiền từng căn (thay cho danh sách cũ). Căn đã nộp không sửa / bỏ được; lỗi theo id căn hộ',
  })
  @ApiOkResponse({ standardSchema: feeDetailResponseSchema })
  setUtilityAmounts(
    @Param('id', { schema: uuidParamSchema }) id: string,
    @Body({ schema: utilityAmountsSchema }) body: UtilityAmounts,
  ) {
    return this.fees.setUtilityAmounts(id, body);
  }

  @Post(':id/payments')
  @ApiOperation({
    summary:
      'Ghi nhận một lần nộp tiền của một căn (phí bắt buộc không vượt số còn phải thu)',
  })
  @ApiCreatedResponse({ standardSchema: paymentResponseSchema })
  collect(
    @CurrentUser() actor: AuthUser,
    @Param('id', { schema: uuidParamSchema }) id: string,
    @Body({ schema: collectPaymentSchema }) body: CollectPayment,
  ) {
    return this.fees.collect(id, body, actor.id);
  }

  @Get(':id/payments/:paymentId/receipt')
  @ApiOperation({
    summary:
      'Biên lai của một lần nộp: số biên lai, số tiền bằng chữ, căn hộ, khoản thu, người thu',
  })
  @ApiOkResponse({ standardSchema: receiptResponseSchema })
  receipt(
    @Param('id', { schema: uuidParamSchema }) id: string,
    @Param('paymentId', { schema: uuidParamSchema }) paymentId: string,
  ) {
    return this.fees.receipt(id, paymentId);
  }

  @Post(':id/payments/:paymentId/void')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Huỷ giao dịch nhập nhầm, kèm lý do (không xoá, không còn tính vào số đã thu)',
  })
  @ApiOkResponse({ standardSchema: paymentResponseSchema })
  voidPayment(
    @CurrentUser() actor: AuthUser,
    @Param('id', { schema: uuidParamSchema }) id: string,
    @Param('paymentId', { schema: uuidParamSchema }) paymentId: string,
    @Body({ schema: voidPaymentSchema }) body: VoidPayment,
  ) {
    return this.fees.voidPayment(id, paymentId, body.reason, actor.id);
  }
}
