import { HttpStatus, Injectable } from '@nestjs/common';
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
import { ResidenceHistoryService } from '../residence-history/residence-history.service.js';
import type { AuthUser } from '../users/users.types.js';
import { toStayResponse } from './stays.mapper.js';
import { type StayData, StaysRepository } from './stays.repository.js';
import {
  type CreateStay,
  type ListStaysQuery,
  type StayResponse,
  stayRuleErrors,
  type UpdateStay,
} from './stays.schemas.js';

const stayNotFound = () =>
  new AppException(
    ErrorCode.STAY_NOT_FOUND,
    'Đăng ký cư trú không tồn tại hoặc đã bị xoá.',
    HttpStatus.NOT_FOUND,
  );

/** Có nhân khẩu thì không lưu thông tin khách (tránh dữ liệu thừa, mâu thuẫn). */
const normalize = (data: StayData): StayData =>
  data.residentId ? { ...data, guestName: null, guestIdentity: null } : data;

@Injectable()
export class StaysService {
  constructor(
    private readonly stays: StaysRepository,
    private readonly history: ResidenceHistoryService,
  ) {}

  async list(query: ListStaysQuery): Promise<Paginated<StayResponse>> {
    const { type, residentId, activeOn, page, pageSize } = query;
    const { items, total } = await this.stays.list(
      { type, residentId, activeOn },
      { page, pageSize },
    );
    return paginate(items.map(toStayResponse), total, { page, pageSize });
  }

  async findOne(id: string): Promise<StayResponse> {
    const stay = await this.stays.findById(id);
    if (!stay) throw stayNotFound();
    return toStayResponse(stay);
  }

  async create(actor: AuthUser, input: CreateStay): Promise<StayResponse> {
    return this.stays.transaction(async (tx) => {
      const data = normalize({
        type: input.type,
        residentId: input.residentId ?? null,
        guestName: input.guestName ?? null,
        guestIdentity: input.guestIdentity ?? null,
        startDate: input.startDate,
        endDate: input.endDate,
        address: input.address,
        reason: input.reason ?? null,
      });
      await this.assertResidentAvailable(tx, data);
      const after = toStayResponse(await this.stays.create(data, tx));
      await this.history.record(tx, {
        kind: 'stays',
        recordId: after.id,
        after,
        actorId: actor.id,
      });
      return after;
    });
  }

  /** Body chỉ có một phần: gộp với bản hiện tại rồi kiểm tra lại toàn bộ quy tắc. */
  async update(
    actor: AuthUser,
    id: string,
    input: UpdateStay,
  ): Promise<StayResponse> {
    return this.stays.transaction(async (tx) => {
      const current = await this.stays.findById(id, tx);
      if (!current) throw stayNotFound();
      const pick = <K extends keyof StayData>(key: K): StayData[K] =>
        (input[key] === undefined ? current[key] : input[key]) as StayData[K];
      const data = normalize({
        type: pick('type'),
        residentId: pick('residentId'),
        guestName: pick('guestName'),
        guestIdentity: pick('guestIdentity'),
        startDate: pick('startDate'),
        endDate: pick('endDate'),
        address: pick('address'),
        reason: pick('reason'),
      });
      const errors = stayRuleErrors(data);
      if (Object.keys(errors).length) throw validationFailed(errors);
      await this.assertResidentAvailable(tx, data, id);

      const before = toStayResponse(current);
      const after = toStayResponse(await this.stays.update(id, data, tx));
      await this.history.record(tx, {
        kind: 'stays',
        recordId: id,
        before,
        after,
        actorId: actor.id,
      });
      return after;
    });
  }

  async remove(actor: AuthUser, id: string): Promise<void> {
    await this.stays.transaction(async (tx) => {
      const current = await this.stays.findById(id, tx);
      if (!current) throw stayNotFound();
      await this.stays.delete(id, tx);
      await this.history.record(tx, {
        kind: 'stays',
        recordId: id,
        before: toStayResponse(current),
        actorId: actor.id,
      });
    });
  }

  /**
   * Nhân khẩu phải tồn tại và không có đăng ký khác chồng ngày. Khoá dòng nhân khẩu để hai request
   * đăng ký cho cùng một người chạy lần lượt (không cùng lọt qua kiểm tra chồng ngày).
   */
  private async assertResidentAvailable(
    tx: Tx,
    data: StayData,
    excludeId?: string,
  ) {
    if (!data.residentId) return;
    await lockRow(tx, 'residents', data.residentId);
    if (!(await this.stays.residentExists(data.residentId, tx)))
      throw validationFailed({ residentId: 'Chọn nhân khẩu.' });
    if (
      await this.stays.hasOverlap(
        data.residentId,
        data.startDate,
        data.endDate,
        excludeId,
        tx,
      )
    ) {
      throw new AppException(
        ErrorCode.STAY_OVERLAP,
        'Thời gian trùng với một đăng ký của nhân khẩu này.',
        HttpStatus.CONFLICT,
        {
          endDate: 'Thời gian trùng với một đăng ký của nhân khẩu này.',
        },
      );
    }
  }
}
