import { HttpStatus, Injectable } from '@nestjs/common';
import { ResidentStatus } from '../../generated/prisma/enums.js';
import { lockRow } from '../../common/database/transaction.js';
import {
  AppException,
  type FieldErrors,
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
import { toResidentResponse } from './residents.mapper.js';
import { ResidentsRepository } from './residents.repository.js';
import type {
  CreateResident,
  ListResidentsQuery,
  ResidentResponse,
  UpdateResident,
} from './residents.schemas.js';

const residentNotFound = () =>
  new AppException(
    ErrorCode.RESIDENT_NOT_FOUND,
    'Nhân khẩu không tồn tại hoặc đã bị xoá.',
    HttpStatus.NOT_FOUND,
  );

const mapWriteError = (error: unknown): never => {
  if (isUniqueViolation(error)) {
    throw new AppException(
      ErrorCode.RESIDENT_IDENTITY_TAKEN,
      'Số CCCD/CMND đã được sử dụng.',
      HttpStatus.CONFLICT,
      {
        identity: 'Số CCCD/CMND đã được sử dụng.',
      },
    );
  }
  if (isForeignKeyViolation(error)) {
    throw new AppException(
      ErrorCode.RESIDENT_HAS_STAYS,
      'Nhân khẩu đang có đăng ký cư trú liên kết.',
      HttpStatus.CONFLICT,
    );
  }
  throw error;
};

@Injectable()
export class ResidentsService {
  constructor(
    private readonly residents: ResidentsRepository,
    private readonly history: ResidenceHistoryService,
  ) {}

  async list(query: ListResidentsQuery): Promise<Paginated<ResidentResponse>> {
    const { search, householdId, status, page, pageSize } = query;
    const { items, total } = await this.residents.list(
      { search, householdId, status },
      { page, pageSize },
    );
    return paginate(items.map(toResidentResponse), total, { page, pageSize });
  }

  async findOne(id: string): Promise<ResidentResponse> {
    const resident = await this.residents.findById(id);
    if (!resident) throw residentNotFound();
    return toResidentResponse(resident);
  }

  async create(
    actor: AuthUser,
    input: CreateResident,
  ): Promise<ResidentResponse> {
    return this.residents
      .transaction(async (tx) => {
        if (!(await this.residents.householdExists(input.householdId, tx)))
          throw validationFailed({ householdId: 'Chọn hộ khẩu.' });
        const after = toResidentResponse(
          await this.residents.create(
            {
              name: input.name,
              birthDate: input.birthDate,
              gender: input.gender,
              identity: input.identity ?? null,
              phone: input.phone ?? null,
              email: input.email ?? null,
              householdId: input.householdId,
              relationship: input.relationship ?? null,
              status: input.status,
            },
            tx,
          ),
        );
        await this.history.record(tx, {
          kind: 'residents',
          recordId: after.id,
          after,
          actorId: actor.id,
        });
        return after;
      })
      .catch(mapWriteError);
  }

  /**
   * Chủ hộ phải luôn là thành viên đang cư trú của hộ mình: muốn chuyển hộ hay đổi trạng thái của chủ hộ
   * thì đổi chủ hộ trước. Khoá dòng nhân khẩu để không race với việc chọn chủ hộ (HouseholdsService).
   */
  async update(
    actor: AuthUser,
    id: string,
    input: UpdateResident,
  ): Promise<ResidentResponse> {
    return this.residents
      .transaction(async (tx) => {
        await lockRow(tx, 'residents', id);
        const current = await this.residents.findById(id, tx);
        if (!current) throw residentNotFound();

        const errors: FieldErrors = {};
        if (
          input.householdId !== undefined &&
          input.householdId !== current.householdId
        ) {
          if (current.headOf)
            errors.householdId =
              'Đổi chủ hộ trước khi chuyển hộ cho người này.';
          else if (
            !(await this.residents.householdExists(input.householdId, tx))
          )
            errors.householdId = 'Chọn hộ khẩu.';
        }
        if (
          current.headOf &&
          input.status !== undefined &&
          input.status !== ResidentStatus.active
        ) {
          errors.status = 'Đổi chủ hộ trước khi cập nhật trạng thái.';
        }
        if (Object.keys(errors).length) throw validationFailed(errors);

        const before = toResidentResponse(current);
        const after = toResidentResponse(
          await this.residents.update(id, input, tx),
        );
        await this.history.record(tx, {
          kind: 'residents',
          recordId: id,
          before,
          after,
          actorId: actor.id,
        });
        return after;
      })
      .catch(mapWriteError);
  }

  /** Không xoá chủ hộ (409 RESIDENT_IS_HEAD) hay người còn đăng ký cư trú (409 RESIDENT_HAS_STAYS). */
  async remove(actor: AuthUser, id: string): Promise<void> {
    await this.residents
      .transaction(async (tx) => {
        await lockRow(tx, 'residents', id);
        const current = await this.residents.findById(id, tx);
        if (!current) throw residentNotFound();
        if (current.headOf) {
          throw new AppException(
            ErrorCode.RESIDENT_IS_HEAD,
            'Đổi chủ hộ trước khi xóa nhân khẩu này.',
            HttpStatus.CONFLICT,
          );
        }
        await this.residents.delete(id, tx);
        await this.history.record(tx, {
          kind: 'residents',
          recordId: id,
          before: toResidentResponse(current),
          actorId: actor.id,
        });
      })
      .catch(mapWriteError);
  }
}
