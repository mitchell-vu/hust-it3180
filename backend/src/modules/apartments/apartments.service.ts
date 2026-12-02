import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException } from '../../common/errors/app.exception.js';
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
const codeTaken = () =>
  new AppException(
    ErrorCode.APARTMENT_CODE_TAKEN,
    'Mã căn hộ đã tồn tại.',
    HttpStatus.CONFLICT,
    { code: 'Mã căn hộ đã tồn tại.' },
  );

/** Ghi rồi bắt lỗi ràng buộc thay vì kiểm tra trước (kiểm tra trước bị race giữa hai request). */
const mapWriteError = (error: unknown): never => {
  if (isUniqueViolation(error)) throw codeTaken();
  if (isRecordNotFound(error)) throw apartmentNotFound();
  // Khoá ngoại (ON DELETE RESTRICT) từ hộ khẩu và dòng phải thu: căn còn được tham chiếu thì không xoá được.
  if (isForeignKeyViolation(error)) {
    throw new AppException(
      ErrorCode.APARTMENT_IN_USE,
      'Căn hộ đang có hộ khẩu, phương tiện hoặc dữ liệu thu phí liên kết.',
      HttpStatus.CONFLICT,
    );
  }
  throw error;
};

@Injectable()
export class ApartmentsService {
  constructor(private readonly apartments: ApartmentsRepository) {}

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
    input: CreateApartment,
    actorId: string,
  ): Promise<ApartmentResponse> {
    const apartment = await this.apartments
      .create(
        {
          code: input.code,
          floor: input.floor,
          area: input.area,
          ownerName: input.ownerName ?? null,
          ownerPhone: input.ownerPhone ?? null,
          status: input.status,
        },
        actorId,
      )
      .catch(mapWriteError);
    return toApartmentResponse(apartment);
  }

  async update(
    id: string,
    input: UpdateApartment,
    actorId: string,
  ): Promise<ApartmentResponse> {
    const apartment = await this.apartments
      .update(id, input, actorId, (current) => {
        if (!current) throw apartmentNotFound();
        const next = {
          status: input.status ?? current.status,
          ownerName:
            input.ownerName === undefined ? current.ownerName : input.ownerName,
        };
        if (needsOwner(next)) {
          throw new AppException(
            ErrorCode.VALIDATION_FAILED,
            'Dữ liệu không hợp lệ.',
            HttpStatus.BAD_REQUEST,
            { ownerName: OWNER_REQUIRED_MESSAGE },
          );
        }
      })
      .catch(mapWriteError);
    return toApartmentResponse(apartment);
  }

  async remove(id: string, actorId: string): Promise<void> {
    await this.apartments.delete(id, actorId).catch(mapWriteError);
  }
}
