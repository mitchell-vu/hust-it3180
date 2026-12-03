import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApartmentPolicy } from '../apartments/apartments.policy.js';
import type { AuthUser } from '../users/users.types.js';
import {
  type ImportRequest,
  importRequestSchema,
  importResultSchema,
} from './imports.schemas.js';
import { ImportsService } from './imports.service.js';

@ApiTags('Imports')
@ApiBearerAuth()
@Can(ApartmentPolicy, 'manage')
@Controller('imports')
export class ImportsController {
  constructor(private readonly imports: ImportsService) {}

  @Post('apartments')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Nhập căn hộ từ CSV (ma_can, tang, dien_tich, chu_so_huu, sdt_chu_so_huu, tinh_trang). dryRun=true: chỉ kiểm tra từng dòng; false: lưu các dòng hợp lệ',
  })
  @ApiOkResponse({ standardSchema: importResultSchema })
  apartments(
    @CurrentUser() actor: AuthUser,
    @Body({ schema: importRequestSchema }) body: ImportRequest,
  ) {
    return this.imports.apartments(body, actor.id);
  }

  @Post('households')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Nhập hộ khẩu và nhân khẩu từ CSV, mỗi dòng một nhân khẩu (ma_ho, ma_can, ho_ten, ngay_sinh, gioi_tinh, cccd, sdt, email, quan_he). Mỗi hộ đúng một dòng quan_he = "Chủ hộ"; hộ có dòng lỗi thì không nhập',
  })
  @ApiOkResponse({ standardSchema: importResultSchema })
  households(
    @CurrentUser() actor: AuthUser,
    @Body({ schema: importRequestSchema }) body: ImportRequest,
  ) {
    return this.imports.households(body, actor.id);
  }
}
