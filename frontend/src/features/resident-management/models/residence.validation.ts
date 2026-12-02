import { AppError, ValidationError } from "@/core/errors";
import { emailError, optionalPhoneError } from "@/core/validation";
import {
    APARTMENT_STATUSES,
    type Apartment,
    GENDERS,
    type Household,
    RESIDENT_STATUSES,
    type ResidenceSnapshot,
    type Resident,
    STAY_TYPES,
    type Stay,
    VEHICLE_TYPES,
    type Vehicle,
} from "./residence.model";

export const validateApartment = (record: Apartment, data: ResidenceSnapshot) => {
    const errors: Partial<Record<keyof Apartment, string>> = {};
    if (!record.code) errors.code = "Nhập mã căn hộ.";
    else if (data.apartments.some((item) => item.id !== record.id && item.code.toLowerCase() === record.code.toLowerCase())) {
        errors.code = "Mã căn hộ đã tồn tại.";
    }
    const floor = Number(record.floor);
    if (!/^[0-9]+$/.test(record.floor) || floor < 1 || floor > 30) errors.floor = "Nhập tầng từ 1 đến 30.";
    if (!/^\d+(\.\d+)?$/.test(record.area) || !Number.isFinite(Number(record.area)) || Number(record.area) <= 0) {
        errors.area = "Nhập diện tích lớn hơn 0.";
    }
    if (!Object.hasOwn(APARTMENT_STATUSES, record.status)) errors.status = "Chọn tình trạng căn hộ.";
    const phone = optionalPhoneError(record.ownerPhone);
    if (phone) errors.ownerPhone = phone;
    if (record.status !== "vacant" && !record.owner) errors.owner = "Nhập chủ sở hữu của căn hộ đang sử dụng.";
    if (Object.keys(errors).length) throw new ValidationError(errors);
};

export const validateHousehold = (record: Household, data: ResidenceSnapshot) => {
    const errors: Partial<Record<keyof Household, string>> = {};
    if (!record.code) errors.code = "Nhập mã hộ khẩu.";
    else if (data.households.some((item) => item.id !== record.id && item.code.toLowerCase() === record.code.toLowerCase())) {
        errors.code = "Mã hộ khẩu đã tồn tại.";
    }
    if (!data.apartments.some((item) => item.id === record.apartmentId)) errors.apartmentId = "Chọn căn hộ.";
    if (record.headId && !data.residents.some((item) => item.id === record.headId && item.householdId === record.id && item.status === "active")) {
        errors.headId = "Chọn thành viên đang cư trú trong hộ.";
    }
    if (Object.keys(errors).length) throw new ValidationError(errors);
};

export const validateResident = (record: Resident, data: ResidenceSnapshot) => {
    const errors: Partial<Record<keyof Resident, string>> = {};
    if (!record.name) errors.name = "Nhập họ và tên.";
    const birthday = new Date(record.birthDate);
    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(record.birthDate) ||
        Number.isNaN(birthday.getTime()) ||
        birthday.toISOString().slice(0, 10) !== record.birthDate ||
        birthday > new Date()
    )
        errors.birthDate = "Nhập ngày sinh hợp lệ.";
    if (!data.households.some((item) => item.id === record.householdId)) errors.householdId = "Chọn hộ khẩu.";
    if (!Object.hasOwn(RESIDENT_STATUSES, record.status)) errors.status = "Chọn trạng thái cư trú.";
    if (!Object.hasOwn(GENDERS, record.gender)) errors.gender = "Chọn giới tính.";
    const phone = optionalPhoneError(record.phone);
    if (phone) errors.phone = phone;
    if (record.email && emailError(record.email)) errors.email = "Email không hợp lệ.";
    if (record.identity && !/^(\d{9}|\d{12})$/.test(record.identity)) errors.identity = "Nhập 9 hoặc 12 chữ số.";
    else if (record.identity && data.residents.some((item) => item.id !== record.id && item.identity === record.identity)) {
        errors.identity = "Số CCCD/CMND đã được sử dụng.";
    }

    if (data.households.some((item) => item.headId === record.id)) {
        if (!data.households.some((item) => item.id === record.householdId && item.headId === record.id)) {
            errors.householdId = "Đổi chủ hộ trước khi chuyển hộ cho người này.";
        }
        if (record.status !== "active") errors.status = "Đổi chủ hộ trước khi cập nhật trạng thái.";
    }
    if (Object.keys(errors).length) throw new ValidationError(errors);
};

export const assertApartmentRemovable = (id: string, data: ResidenceSnapshot) => {
    if (data.households.some((item) => item.apartmentId === id)) throw new AppError("Căn hộ đang có hộ khẩu liên kết.");
    if (data.vehicles.some((item) => item.apartmentId === id)) throw new AppError("Căn hộ đang có phương tiện đăng ký.");
};

export const assertHouseholdRemovable = (id: string, data: ResidenceSnapshot) => {
    if (data.residents.some((item) => item.householdId === id)) throw new AppError("Hộ khẩu đang có nhân khẩu liên kết.");
};

export const assertResidentRemovable = (id: string, data: ResidenceSnapshot) => {
    if (data.stays.some((item) => item.residentId === id)) throw new AppError("Nhân khẩu đang có đăng ký cư trú liên kết.");
    if (data.households.some((item) => item.headId === id)) throw new AppError("Đổi chủ hộ trước khi xóa nhân khẩu này.");
};

const isCalendarDate = (value: string) => {
    const date = new Date(value);
    return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

export const validateStay = (record: Stay, data: ResidenceSnapshot) => {
    const errors: Partial<Record<keyof Stay, string>> = {};
    if (record.residentId) {
        if (!data.residents.some((item) => item.id === record.residentId)) errors.residentId = "Chọn nhân khẩu.";
    } else if (record.type !== "temporary") {
        errors.residentId = "Chọn nhân khẩu tạm vắng.";
    } else {
        if (!record.guestName) errors.guestName = "Nhập họ tên người tạm trú, hoặc chọn nhân khẩu có sẵn.";
        if (record.guestIdentity && !/^(\d{9}|\d{12})$/.test(record.guestIdentity)) errors.guestIdentity = "Nhập 9 hoặc 12 chữ số.";
    }
    if (!Object.hasOwn(STAY_TYPES, record.type)) errors.type = "Chọn loại đăng ký.";
    if (!isCalendarDate(record.start)) errors.start = "Nhập ngày bắt đầu hợp lệ.";
    if (!isCalendarDate(record.end) || record.end < record.start) errors.end = "Ngày kết thúc phải từ ngày bắt đầu trở đi.";
    else if (
        !errors.start &&
        record.residentId &&
        data.stays.some((item) => item.id !== record.id && item.residentId === record.residentId && item.start <= record.end && item.end >= record.start)
    ) {
        errors.end = "Thời gian trùng với một đăng ký của nhân khẩu này.";
    }
    if (!record.address) errors.address = "Nhập địa chỉ.";
    if (Object.keys(errors).length) throw new ValidationError(errors);
};

/** Chuẩn hoá biển số để so trùng: bỏ khoảng trắng, dấu chấm, gạch ngang; viết hoa. */
export const normalizePlate = (plate: string) => plate.toUpperCase().replace(/[\s.-]/g, "");

/** Biển số Việt Nam, ví dụ 29A-123.45, 30H-1234, 29B1-234.56. */
const PLATE_PATTERN = /^\d{2}[A-Z]{1,2}\d{0,2}\d{4,5}$/;

export const validateVehicle = (record: Vehicle, data: ResidenceSnapshot) => {
    const errors: Partial<Record<keyof Vehicle, string>> = {};
    const plate = normalizePlate(record.plate);
    if (!plate) errors.plate = "Nhập biển số.";
    else if (!PLATE_PATTERN.test(plate)) errors.plate = "Biển số không hợp lệ (ví dụ 29A-123.45).";
    else if (data.vehicles.some((item) => item.id !== record.id && !item.end && !record.end && normalizePlate(item.plate) === plate)) {
        errors.plate = "Biển số đang được đăng ký gửi.";
    }
    if (!Object.hasOwn(VEHICLE_TYPES, record.type)) errors.type = "Chọn loại phương tiện.";
    if (!data.apartments.some((item) => item.id === record.apartmentId)) errors.apartmentId = "Chọn căn hộ.";
    if (!isCalendarDate(record.start)) errors.start = "Nhập ngày bắt đầu gửi hợp lệ.";
    if (record.end && (!isCalendarDate(record.end) || (!errors.start && record.end < record.start))) {
        errors.end = "Ngày ngừng gửi phải từ ngày bắt đầu trở đi.";
    }
    if (Object.keys(errors).length) throw new ValidationError(errors);
};
