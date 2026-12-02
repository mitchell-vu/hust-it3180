import { HttpStatus, Injectable } from '@nestjs/common';
import {
  AppException,
  validationFailed,
} from '../../common/errors/app.exception.js';
import { ErrorCode } from '../../common/errors/error-codes.js';
import {
  isForeignKeyViolation,
  isRecordNotFound,
  isUniqueViolation,
} from '../../common/errors/prisma-errors.js';
import {
  type Paginated,
  paginate,
} from '../../common/pagination/pagination.js';
import { ResidenceHistoryService } from '../residence-history/residence-history.service.js';
import type { AuthUser } from '../users/users.types.js';
import { toApartmentResponse } from './apartments.mapper.js';
import { ApartmentsRepository } from './apartments.repository.js';
import {
  type ApartmentResponse,
  type CreateApartment,
  type ListApartmentsQuery,
  needsOwner,
  OWNER_REQUIRED_MESSAGE,
  type UpdateApartment,
} from './apartments.schemas.js';

const apartmentNotFound = () =>
  new AppException(
    ErrorCode.APARTMENT_NOT_FOUND,
    'Căn hộ không tồn tại hoặc đã bị xoá.',
    HttpStatus.NOT_FOUND,
  );

/** Ghi rồi bắt lỗi ràng buộc thay vì kiểm tra trước (kiểm tra trước bị race giữa hai request). */
const mapWriteError = (error: unknown): never => {
  if (isUniqueViolation(error)) {
    throw new AppException(
      ErrorCode.APARTMENT_CODE_TAKEN,
      'Mã căn hộ đã tồn tại.',
      HttpStatus.CONFLICT,
      {
        code: 'Mã căn hộ đã tồn tại.',
      },
    );
  }
  if (isRecordNotFound(error)) throw apartmentNotFound();
  if (isForeignKeyViolation(error)) {
    throw new AppException(
      ErrorCode.APARTMENT_IN_USE,
      'Căn hộ đang có hộ khẩu liên kết.',
      HttpStatus.CONFLICT,
    );
  }
  throw error;
};

@Injectable()
export class ApartmentsService {
  constructor(
    private readonly apartments: ApartmentsRepository,
    private readonly history: ResidenceHistoryService,
  ) {}

  async list(
    query: ListApartmentsQuery,
  ): Promise<Paginated<ApartmentResponse>> {
    const { search, status, floor, sortBy, sortOrder, page, pageSize } = query;
    const { items, total } = await this.apartments.list(
      { search, status, floor },
      { sortBy, sortOrder },
      { page, pageSize },
    );
    return paginate(items.map(toApartmentResponse), total, { page, pageSize });
  }

  async findOne(id: string): Promise<ApartmentResponse> {
    const apartment = await this.apartments.findById(id);
    if (!apartment) throw apartmentNotFound();
    return toApartmentResponse(apartment);
  }

  async create(
    actor: AuthUser,
    input: CreateApartment,
  ): Promise<ApartmentResponse> {
    return this.apartments
      .transaction(async (tx) => {
        const after = toApartmentResponse(
          await this.apartments.create(
            {
              code: input.code,
              floor: input.floor,
              area: input.area,
              ownerName: input.ownerName ?? null,
              ownerPhone: input.ownerPhone ?? null,
              status: input.status,
            },
            tx,
          ),
        );
        await this.history.record(tx, {
          kind: 'apartments',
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
    input: UpdateApartment,
  ): Promise<ApartmentResponse> {
    return this.apartments
      .transaction(async (tx) => {
        const current = await this.apartments.findById(id, tx);
        if (!current) throw apartmentNotFound();
        // "Căn đang sử dụng phải có chủ" xét trên trạng thái sau khi sửa (body chỉ có một phần).
        const ownerName =
          input.ownerName === undefined ? current.ownerName : input.ownerName;
        if (needsOwner({ status: input.status ?? current.status, ownerName })) {
          throw validationFailed({ ownerName: OWNER_REQUIRED_MESSAGE });
        }
        const before = toApartmentResponse(current);
        const after = toApartmentResponse(
          await this.apartments.update(id, input, tx),
        );
        await this.history.record(tx, {
          kind: 'apartments',
          recordId: id,
          before,
          after,
          actorId: actor.id,
        });
        return after;
      })
      .catch(mapWriteError);
  }

  /** Xoá hẳn căn hộ. Căn còn hộ khẩu bị khoá ngoại chặn (409 APARTMENT_IN_USE). */
  async remove(actor: AuthUser, id: string): Promise<void> {
    await this.apartments
      .transaction(async (tx) => {
        const current = await this.apartments.findById(id, tx);
        if (!current) throw apartmentNotFound();
        await this.apartments.delete(id, tx);
        await this.history.record(tx, {
          kind: 'apartments',
          recordId: id,
          before: toApartmentResponse(current),
          actorId: actor.id,
        });
      })
      .catch(mapWriteError);
  }
}
