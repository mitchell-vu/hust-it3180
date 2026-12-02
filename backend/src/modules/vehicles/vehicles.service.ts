import { HttpStatus, Injectable } from '@nestjs/common';
import type { Tx } from '../../common/database/transaction.js';
import {
  AppException,
  validationFailed,
} from '../../common/errors/app.exception.js';
import { ErrorCode } from '../../common/errors/error-codes.js';
import {
  type Paginated,
  paginate,
} from '../../common/pagination/pagination.js';
import { todayInVietnam } from '../../common/validation/validation.js';
import { recordResidenceChange } from '../residence-changes/residence-changes.repository.js';
import { toVehicleResponse } from './vehicles.mapper.js';
import { type VehicleData, VehiclesRepository } from './vehicles.repository.js';
import {
  type CreateVehicle,
  type ListVehiclesQuery,
  normalizePlate,
  type UpdateVehicle,
  type VehicleResponse,
  vehicleRuleErrors,
} from './vehicles.schemas.js';

const vehicleNotFound = () =>
  new AppException(
    ErrorCode.VEHICLE_NOT_FOUND,
    'Phương tiện không tồn tại hoặc đã bị xoá.',
    HttpStatus.NOT_FOUND,
  );

/**
 * Phương tiện đăng ký gửi theo căn hộ: căn cứ tính phí gửi xe. Ngừng gửi thì nhập ngày ngừng thay vì xoá,
 * để giữ lịch sử tính phí. Mọi thay đổi được ghi vào lịch sử hồ sơ dân cư (kind = vehicles).
 */
@Injectable()
export class VehiclesService {
  constructor(private readonly vehicles: VehiclesRepository) {}

  async list(query: ListVehiclesQuery): Promise<Paginated<VehicleResponse>> {
    const { search, apartmentId, type, active, page, pageSize } = query;
    const today = todayInVietnam();
    // active=false (đã ngừng gửi) lọc trong bộ nhớ: số xe của một chung cư nhỏ.
    const { items, total } = await this.vehicles.list(
      { search, apartmentId, type, activeOn: active ? today : undefined },
      active === false ? { page: 1, pageSize: 10_000 } : { page, pageSize },
    );
    if (active === false) {
      const stopped = items
        .map((row) => toVehicleResponse(row, today))
        .filter((vehicle) => !vehicle.active);
      return paginate(
        stopped.slice((page - 1) * pageSize, page * pageSize),
        stopped.length,
        { page, pageSize },
      );
    }
    return paginate(
      items.map((row) => toVehicleResponse(row, today)),
      total,
      { page, pageSize },
    );
  }

  async findOne(id: string): Promise<VehicleResponse> {
    const vehicle = await this.vehicles.findById(id);
    if (!vehicle) throw vehicleNotFound();
    return toVehicleResponse(vehicle);
  }

  async create(
    input: CreateVehicle,
    actorId: string,
  ): Promise<VehicleResponse> {
    return this.vehicles.transaction(async (tx) => {
      const data: VehicleData = {
        plate: input.plate,
        type: input.type,
        apartmentId: input.apartmentId,
        ownerName: input.ownerName ?? null,
        startDate: input.startDate,
        endDate: input.endDate ?? null,
      };
      await this.assertAvailable(tx, data);
      const after = toVehicleResponse(await this.vehicles.create(data, tx));
      await recordResidenceChange(tx, {
        kind: 'vehicles',
        recordId: after.id,
        actorId,
        after,
      });
      return after;
    });
  }

  /** Body chỉ có một phần: gộp với bản hiện tại rồi kiểm tra lại toàn bộ quy tắc. */
  async update(
    id: string,
    input: UpdateVehicle,
    actorId: string,
  ): Promise<VehicleResponse> {
    return this.vehicles.transaction(async (tx) => {
      const current = await this.vehicles.findById(id, tx);
      if (!current) throw vehicleNotFound();
      const data: VehicleData = {
        plate: input.plate ?? current.plate,
        type: input.type ?? current.type,
        apartmentId: input.apartmentId ?? current.apartmentId,
        ownerName:
          input.ownerName === undefined ? current.ownerName : input.ownerName,
        startDate: input.startDate ?? current.startDate,
        endDate: input.endDate === undefined ? current.endDate : input.endDate,
      };
      const errors = vehicleRuleErrors(data);
      if (Object.keys(errors).length) throw validationFailed(errors);
      await this.assertAvailable(tx, data, id);

      const before = toVehicleResponse(current);
      const after = toVehicleResponse(await this.vehicles.update(id, data, tx));
      await recordResidenceChange(tx, {
        kind: 'vehicles',
        recordId: id,
        actorId,
        before,
        after,
      });
      return after;
    });
  }

  async remove(id: string, actorId: string): Promise<void> {
    await this.vehicles.transaction(async (tx) => {
      const current = await this.vehicles.findById(id, tx);
      if (!current) throw vehicleNotFound();
      await this.vehicles.delete(id, tx);
      await recordResidenceChange(tx, {
        kind: 'vehicles',
        recordId: id,
        actorId,
        before: toVehicleResponse(current),
      });
    });
  }

  /** Căn hộ phải tồn tại; biển số không được đang gửi ở một đăng ký khác (khi đăng ký này cũng đang gửi). */
  private async assertAvailable(tx: Tx, data: VehicleData, excludeId?: string) {
    if (!(await this.vehicles.apartmentExists(data.apartmentId, tx)))
      throw validationFailed({ apartmentId: 'Chọn căn hộ.' });
    if (data.endDate) return;
    const plateKey = normalizePlate(data.plate);
    await this.vehicles.lockPlate(plateKey, tx);
    if (await this.vehicles.plateInUse(plateKey, excludeId, tx)) {
      throw new AppException(
        ErrorCode.VEHICLE_PLATE_TAKEN,
        'Biển số đang được đăng ký gửi.',
        HttpStatus.CONFLICT,
        {
          plate: 'Biển số đang được đăng ký gửi.',
        },
      );
    }
  }
}
