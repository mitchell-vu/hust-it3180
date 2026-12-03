import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { uuidParamSchema } from '../../common/validation/validation.js';
import { FeePolicy } from '../fees/fees.policy.js';
import type { AuthUser } from '../users/users.types.js';
import {
  feeNoticesResponseSchema,
  type NoticeQuery,
  noticeQuerySchema,
  type PaymentSettingsInput,
  paymentSettingsResponseSchema,
  paymentSettingsSchema,
  type SendNotices,
  sendNoticesResponseSchema,
  sendNoticesSchema,
} from './notices.schemas.js';
import { NoticesService } from './notices.service.js';

@ApiTags('Notices')
@ApiBearerAuth()
@Can(FeePolicy, 'manage')
@Controller()
export class NoticesController {
  constructor(private readonly notices: NoticesService) {}

  @Get('settings/payment')
  @ApiOperation({
    summary: 'Tài khoản nhận tiền dùng cho mã VietQR (null nếu chưa cấu hình)',
  })
  @ApiOkResponse({ standardSchema: paymentSettingsResponseSchema })
  getSettings() {
    return this.notices.getSettings();
  }

  @Put('settings/payment')
  @ApiOperation({ summary: 'Lưu tài khoản nhận tiền cho mã VietQR' })
  @ApiOkResponse({ standardSchema: paymentSettingsResponseSchema })
  saveSettings(
    @CurrentUser() actor: AuthUser,
    @Body({ schema: paymentSettingsSchema }) body: PaymentSettingsInput,
  ) {
    return this.notices.saveSettings(body, actor.id);
  }

  @Get('fees/:id/notices')
  @ApiOperation({
    summary:
      'Phiếu thông báo thu phí của cả đợt hoặc một căn: phải thu, đã thu, còn lại, nội dung chuyển khoản, mã VietQR, số lần đã báo / nhắc',
  })
  @ApiOkResponse({ standardSchema: feeNoticesResponseSchema })
  list(
    @Param('id', { schema: uuidParamSchema }) id: string,
    @Query({ schema: noticeQuerySchema }) query: NoticeQuery,
  ) {
    return this.notices.notices(id, query);
  }

  @Post('fees/:id/notices/send')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Gửi email thông báo thu phí (kind=notice) hoặc nhắc nợ quá hạn (kind=reminder) tới chủ hộ; ghi kết quả từng căn',
  })
  @ApiOkResponse({ standardSchema: sendNoticesResponseSchema })
  send(
    @CurrentUser() actor: AuthUser,
    @Param('id', { schema: uuidParamSchema }) id: string,
    @Body({ schema: sendNoticesSchema }) body: SendNotices,
  ) {
    return this.notices.send(id, body, actor.id);
  }
}
