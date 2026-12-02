import { HttpStatus, Injectable } from '@nestjs/common';
import { AppException } from '../../common/errors/app.exception.js';
import { ErrorCode } from '../../common/errors/error-codes.js';
import {
  isRecordNotFound,
  isUniqueViolation,
} from '../../common/errors/prisma-errors.js';
import {
  type Paginated,
  paginate,
} from '../../common/pagination/pagination.js';
import { toApartmentResponse } from './apartments.mapper.js';
import { ApartmentsRepository } from './apartments.repository.js';
import type {
  ApartmentResponse,
  CreateApartment,
  ListApartmentsQuery,
  UpdateApartment,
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

  async create(input: CreateApartment): Promise<ApartmentResponse> {
    const apartment = await this.apartments
      .create({
        code: input.code,
        floor: input.floor,
        area: input.area,
        ownerName: input.ownerName ?? null,
        ownerPhone: input.ownerPhone ?? null,
        status: input.status,
      })
      .catch(mapWriteError);
    return toApartmentResponse(apartment);
  }

  async update(id: string, input: UpdateApartment): Promise<ApartmentResponse> {
    const apartment = await this.apartments
      .update(id, input)
      .catch(mapWriteError);
    return toApartmentResponse(apartment);
  }

  /**
   * Xoá hẳn căn hộ. Khi có module hộ khẩu / khoản thu, khoá ngoại sẽ chặn xoá căn còn được tham chiếu
   * (map lỗi P2003 sang 409 tại đây).
   */
  async remove(id: string): Promise<void> {
    await this.apartments.delete(id).catch(mapWriteError);
  }
}
