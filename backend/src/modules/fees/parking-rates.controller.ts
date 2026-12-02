import { Body, Controller, Get, Put } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthUser } from '../users/users.types.js';
import { FeePolicy } from './fees.policy.js';
import { type ParkingRates, parkingRatesSchema } from './fees.schemas.js';
import { FeesService } from './fees.service.js';

@ApiTags('Fees')
@ApiBearerAuth()
@Can(FeePolicy, 'manage')
@Controller('settings/parking-rates')
export class ParkingRatesController {
  constructor(private readonly fees: FeesService) {}

  @Get()
  @ApiOperation({
    summary:
      'Đơn giá gửi xe hiện hành (đ/xe/tháng). Mặc định 70.000 xe máy, 1.200.000 ô tô',
  })
  @ApiOkResponse({ standardSchema: parkingRatesSchema })
  get() {
    return this.fees.getParkingRates();
  }

  @Put()
  @ApiOperation({
    summary:
      'Đổi đơn giá gửi xe: áp dụng cho các đợt phí gửi xe lập sau đó, đợt cũ giữ đơn giá lúc lập',
  })
  @ApiOkResponse({ standardSchema: parkingRatesSchema })
  save(
    @CurrentUser() actor: AuthUser,
    @Body({ schema: parkingRatesSchema }) body: ParkingRates,
  ) {
    return this.fees.saveParkingRates(body, actor.id);
  }
}
