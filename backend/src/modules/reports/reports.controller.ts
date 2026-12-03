import { Controller, Get, Param, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { uuidParamSchema } from '../../common/validation/validation.js';
import { ReportPolicy } from './reports.policy.js';
import {
  debtReportSchema,
  feeReportSchema,
  type PaymentReportFilter,
  paymentReportFilterSchema,
  paymentReportSchema,
  reportApartmentsSchema,
  type ReportFilter,
  reportFilterSchema,
  type StatementFilter,
  statementFilterSchema,
  statementSchema,
} from './reports.schemas.js';
import { ReportsService } from './reports.service.js';

@ApiTags('Reports')
@ApiBearerAuth()
@Can(ReportPolicy, 'view')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('fees')
  @ApiOperation({
    summary: 'Thống kê theo khoản thu (lọc theo kỳ, loại) và tổng cộng',
  })
  @ApiOkResponse({ standardSchema: feeReportSchema })
  fees(@Query({ schema: reportFilterSchema }) filter: ReportFilter) {
    return this.reports.fees(filter);
  }

  @Get('debts')
  @ApiOperation({
    summary: 'Công nợ: các căn còn nợ phí bắt buộc, quá hạn lên đầu',
  })
  @ApiOkResponse({ standardSchema: debtReportSchema })
  debts(@Query({ schema: reportFilterSchema }) filter: ReportFilter) {
    return this.reports.debts(filter);
  }

  @Get('payments')
  @ApiOperation({
    summary:
      'Đối soát dòng tiền: giao dịch theo ngày thu thực tế (giờ Việt Nam), tổng theo ngày, loại và người thu',
  })
  @ApiOkResponse({ standardSchema: paymentReportSchema })
  payments(
    @Query({ schema: paymentReportFilterSchema }) filter: PaymentReportFilter,
  ) {
    return this.reports.payments(filter);
  }

  @Get('apartments')
  @ApiOperation({ summary: 'Các căn hộ có khoản phải thu (để chọn bảng kê)' })
  @ApiOkResponse({ standardSchema: reportApartmentsSchema })
  apartments() {
    return this.reports.apartments();
  }

  @Get('apartments/:apartmentId')
  @ApiOperation({
    summary:
      'Bảng kê thu phí của một căn hộ (lọc theo kỳ hoặc khoảng kỳ, loại)',
  })
  @ApiOkResponse({ standardSchema: statementSchema })
  statement(
    @Param('apartmentId', { schema: uuidParamSchema }) apartmentId: string,
    @Query({ schema: statementFilterSchema }) filter: StatementFilter,
  ) {
    return this.reports.statement(apartmentId, filter);
  }
}
