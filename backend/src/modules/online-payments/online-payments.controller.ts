import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { uuidParamSchema } from '../../common/validation/validation.js';
import { FeePolicy } from '../fees/fees.policy.js';
import type { AuthUser } from '../users/users.types.js';
import {
  type AssignOnlinePayment,
  assignOnlinePaymentSchema,
  type IgnoreOnlinePayment,
  ignoreOnlinePaymentSchema,
  type ListOnlinePaymentsQuery,
  listOnlinePaymentsQuerySchema,
  onlinePaymentListSchema,
  onlinePaymentResponseSchema,
  type WebhookPayload,
  webhookSchema,
} from './online-payments.schemas.js';
import { OnlinePaymentsService } from './online-payments.service.js';

@ApiTags('Online payments')
@Controller()
export class OnlinePaymentsController {
  constructor(private readonly payments: OnlinePaymentsService) {}

  @Public()
  @Post('payments/webhook')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Cổng thanh toán báo kết quả giao dịch. Header X-Signature = hex HMAC-SHA256 của "externalId|amount|paidAt|content". Gửi lại cùng externalId không ghi trùng',
  })
  @ApiHeader({ name: 'X-Signature', required: true })
  @ApiOkResponse({ standardSchema: onlinePaymentResponseSchema })
  webhook(
    @Headers('x-signature') signature: string | undefined,
    @Body({ schema: webhookSchema }) body: WebhookPayload,
  ) {
    return this.payments.receive(body, signature);
  }

  @Get('online-payments')
  @ApiBearerAuth()
  @Can(FeePolicy, 'manage')
  @ApiOperation({
    summary:
      'Giao dịch trực tuyến đã nhận (lọc theo trạng thái), mới nhất trước',
  })
  @ApiOkResponse({ standardSchema: onlinePaymentListSchema })
  list(
    @Query({ schema: listOnlinePaymentsQuerySchema })
    query: ListOnlinePaymentsQuery,
  ) {
    return this.payments.list(query);
  }

  @Post('online-payments/:id/assign')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @Can(FeePolicy, 'manage')
  @ApiOperation({
    summary:
      'Gán giao dịch chưa khớp vào một căn của đợt thu và ghi giao dịch nộp tiền',
  })
  @ApiOkResponse({ standardSchema: onlinePaymentResponseSchema })
  assign(
    @CurrentUser() actor: AuthUser,
    @Param('id', { schema: uuidParamSchema }) id: string,
    @Body({ schema: assignOnlinePaymentSchema }) body: AssignOnlinePayment,
  ) {
    return this.payments.assign(id, body, actor.id);
  }

  @Post('online-payments/:id/ignore')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @Can(FeePolicy, 'manage')
  @ApiOperation({
    summary: 'Đánh dấu giao dịch chưa khớp là không phải tiền thu phí',
  })
  @ApiOkResponse({ standardSchema: onlinePaymentResponseSchema })
  ignore(
    @CurrentUser() actor: AuthUser,
    @Param('id', { schema: uuidParamSchema }) id: string,
    @Body({ schema: ignoreOnlinePaymentSchema }) body: IgnoreOnlinePayment,
  ) {
    return this.payments.ignore(id, body.note, actor.id);
  }
}
