import { HttpStatus, Injectable } from '@nestjs/common';
import { ResidentStatus } from '../../generated/prisma/enums.js';
import { lockRow, type Tx } from '../../common/database/transaction.js';
import {
  AppException,
  validationFailed,
} from '../../common/errors/app.exception.js';
import { ErrorCode } from '../../common/errors/error-codes.js';
import {
  isForeignKeyViolation,
  isUniqueViolation,
} from '../../common/errors/prisma-errors.js';
import {
  type Paginated,
  paginate,
} from '../../common/pagination/pagination.js';
import { ResidenceHistoryService } from '../residence-history/residence-history.service.js';
import type { AuthUser } from '../users/users.types.js';
import { toHouseholdResponse } from './households.mapper.js';
import { HouseholdsRepository } from './households.repository.js';
import type {
  CreateHousehold,
  HouseholdResponse,
  ListHouseholdsQuery,
  UpdateHousehold,
} from './households.schemas.js';

const householdNotFound = () =>
  new AppException(
    ErrorCode.HOUSEHOLD_NOT_FOUND,
    'Hộ khẩu không tồn tại hoặc đã bị xoá.',
    HttpStatus.NOT_FOUND,
  );

const mapWriteError = (error: unknown): never => {
  if (isUniqueViolation(error)) {
    throw new AppException(
      ErrorCode.HOUSEHOLD_CODE_TAKEN,
      'Mã hộ khẩu đã tồn tại.',
      HttpStatus.CONFLICT,
      {
        code: 'Mã hộ khẩu đã tồn tại.',
      },
    );
  }
  if (isForeignKeyViolation(error)) {
    throw new AppException(
      ErrorCode.HOUSEHOLD_HAS_RESIDENTS,
      'Hộ khẩu đang có nhân khẩu liên kết.',
      HttpStatus.CONFLICT,
    );
  }
  throw error;
};

@Injectable()
export class HouseholdsService {
  constructor(
    private readonly households: HouseholdsRepository,
    private readonly history: ResidenceHistoryService,
  ) {}

  async list(
    query: ListHouseholdsQuery,
  ): Promise<Paginated<HouseholdResponse>> {
    const { search, apartmentId, page, pageSize } = query;
    const { items, total } = await this.households.list(
      { search, apartmentId },
      { page, pageSize },
    );
    return paginate(items.map(toHouseholdResponse), total, { page, pageSize });
  }

  async findOne(id: string): Promise<HouseholdResponse> {
    const household = await this.households.findById(id);
    if (!household) throw householdNotFound();
    return toHouseholdResponse(household);
  }

  async create(
    actor: AuthUser,
    input: CreateHousehold,
  ): Promise<HouseholdResponse> {
    return this.households
      .transaction(async (tx) => {
        await this.assertApartmentExists(tx, input.apartmentId);
        const after = toHouseholdResponse(
          await this.households.create(
            { code: input.code, apartmentId: input.apartmentId, headId: null },
            tx,
          ),
        );
        await this.history.record(tx, {
          kind: 'households',
          recordId: after.id,
          after,
          actorId: actor.id,
        });
        return after;
      })
      .catch(mapWriteError);
  }

  async update(
    actor: AuthUser,
    id: string,
    input: UpdateHousehold,
  ): Promise<HouseholdResponse> {
    return this.households
      .transaction(async (tx) => {
        const current = await this.households.findById(id, tx);
        if (!current) throw householdNotFound();
        if (input.apartmentId !== undefined)
          await this.assertApartmentExists(tx, input.apartmentId);
        if (input.headId) await this.assertActiveMember(tx, id, input.headId);

        const before = toHouseholdResponse(current);
        const after = toHouseholdResponse(
          await this.households.update(id, input, tx),
        );
        await this.history.record(tx, {
          kind: 'households',
          recordId: id,
          before,
          after,
          actorId: actor.id,
        });
        return after;
      })
      .catch(mapWriteError);
  }

  /** Hộ còn nhân khẩu (kể cả đã chuyển đi / đã mất) bị khoá ngoại chặn: 409 HOUSEHOLD_HAS_RESIDENTS. */
  async remove(actor: AuthUser, id: string): Promise<void> {
    await this.households
      .transaction(async (tx) => {
        const current = await this.households.findById(id, tx);
        if (!current) throw householdNotFound();
        await this.households.delete(id, tx);
        await this.history.record(tx, {
          kind: 'households',
          recordId: id,
          before: toHouseholdResponse(current),
          actorId: actor.id,
        });
      })
      .catch(mapWriteError);
  }

  private async assertApartmentExists(tx: Tx, apartmentId: string) {
    if (!(await this.households.apartmentExists(apartmentId, tx)))
      throw validationFailed({ apartmentId: 'Chọn căn hộ.' });
  }

  /**
   * Chủ hộ phải là nhân khẩu đang cư trú của chính hộ này. Khoá dòng nhân khẩu trước khi kiểm tra
   * để không cùng lúc bị chuyển hộ / đổi trạng thái ở request khác (xem ResidentsService).
   */
  private async assertActiveMember(
    tx: Tx,
    householdId: string,
    residentId: string,
  ) {
    await lockRow(tx, 'residents', residentId);
    const resident = await tx.resident.findUnique({
      where: { id: residentId },
      select: { householdId: true, status: true },
    });
    if (
      resident?.householdId !== householdId ||
      resident.status !== ResidentStatus.active
    ) {
      throw validationFailed({
        headId: 'Chọn thành viên đang cư trú trong hộ.',
      });
    }
  }
}
