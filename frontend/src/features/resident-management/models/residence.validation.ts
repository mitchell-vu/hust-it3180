import { ValidationError } from "@/core/errors";
import { emailError, optionalPhoneError } from "@/core/validation";
import { APARTMENT_STATUSES, GENDERS, RESIDENT_STATUSES, type ResidenceDraft, STAY_TYPES, VEHICLE_TYPES } from "./residence.model";

/*
 * Chỉ kiểm tra những gì nhìn thấy được trên chính form (bắt buộc, định dạng, khoảng ngày) để báo lỗi sớm.
 * Ràng buộc cần dữ liệu khác (trùng mã / CCCD / biển số, chủ hộ, trùng thời gian, còn liên kết khi xoá)
 * do backend kiểm tra và trả lỗi theo trường, nên frontend không cần tải toàn bộ hồ sơ.
 */

type Apartment = ResidenceDraft<"apartments">;
type Household = ResidenceDraft<"households">;
type Resident = ResidenceDraft<"residents">;
type Stay = ResidenceDraft<"stays">;
type Vehicle = ResidenceDraft<"vehicles">;

export const validateApartment = (record: Apartment) => {
    const errors: Partial<Record<keyof Apartment, string>> = {};
    if (!record.code) errors.code = "Nhập mã căn hộ.";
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

export const validateHousehold = (record: Household) => {
    const errors: Partial<Record<keyof Household, string>> = {};
    if (!record.code) errors.code = "Nhập mã hộ khẩu.";
    if (!record.apartmentId) errors.apartmentId = "Chọn căn hộ.";
    if (Object.keys(errors).length) throw new ValidationError(errors);
};

export const validateResident = (record: Resident) => {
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
    if (!record.householdId) errors.householdId = "Chọn hộ khẩu.";
    if (!Object.hasOwn(RESIDENT_STATUSES, record.status)) errors.status = "Chọn trạng thái cư trú.";
    if (!Object.hasOwn(GENDERS, record.gender)) errors.gender = "Chọn giới tính.";
    const phone = optionalPhoneError(record.phone);
    if (phone) errors.phone = phone;
    if (record.email && emailError(record.email)) errors.email = "Email không hợp lệ.";
    if (record.identity && !/^(\d{9}|\d{12})$/.test(record.identity)) errors.identity = "Nhập 9 hoặc 12 chữ số.";
    if (Object.keys(errors).length) throw new ValidationError(errors);
};

const isCalendarDate = (value: string) => {
    const date = new Date(value);
    return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

export const validateStay = (record: Stay) => {
    const errors: Partial<Record<keyof Stay, string>> = {};
    // Có chọn nhân khẩu: backend kiểm tra nhân khẩu còn tồn tại và không trùng thời gian với đăng ký khác.
    if (!record.residentId && record.type !== "temporary") {
        errors.residentId = "Chọn nhân khẩu tạm vắng.";
    } else if (!record.residentId) {
        if (!record.guestName) errors.guestName = "Nhập họ tên người tạm trú, hoặc chọn nhân khẩu có sẵn.";
        if (record.guestIdentity && !/^(\d{9}|\d{12})$/.test(record.guestIdentity)) errors.guestIdentity = "Nhập 9 hoặc 12 chữ số.";
    }
    if (!Object.hasOwn(STAY_TYPES, record.type)) errors.type = "Chọn loại đăng ký.";
    if (!isCalendarDate(record.start)) errors.start = "Nhập ngày bắt đầu hợp lệ.";
    if (!isCalendarDate(record.end) || record.end < record.start) errors.end = "Ngày kết thúc phải từ ngày bắt đầu trở đi.";
    if (!record.address) errors.address = "Nhập địa chỉ.";
    if (Object.keys(errors).length) throw new ValidationError(errors);
};

/** Chuẩn hoá biển số để so trùng: bỏ khoảng trắng, dấu chấm, gạch ngang; viết hoa. */
export const normalizePlate = (plate: string) => plate.toUpperCase().replace(/[\s.-]/g, "");

/** Biển số Việt Nam, ví dụ 29A-123.45, 30H-1234, 29B1-234.56. */
const PLATE_PATTERN = /^\d{2}[A-Z]{1,2}\d{0,2}\d{4,5}$/;

export const validateVehicle = (record: Vehicle) => {
    const errors: Partial<Record<keyof Vehicle, string>> = {};
    const plate = normalizePlate(record.plate);
    if (!plate) errors.plate = "Nhập biển số.";
    else if (!PLATE_PATTERN.test(plate)) errors.plate = "Biển số không hợp lệ (ví dụ 29A-123.45).";
    if (!Object.hasOwn(VEHICLE_TYPES, record.type)) errors.type = "Chọn loại phương tiện.";
    if (!record.apartmentId) errors.apartmentId = "Chọn căn hộ.";
    if (!isCalendarDate(record.start)) errors.start = "Nhập ngày bắt đầu gửi hợp lệ.";
    if (record.end && (!isCalendarDate(record.end) || (!errors.start && record.end < record.start))) {
        errors.end = "Ngày ngừng gửi phải từ ngày bắt đầu trở đi.";
    }
    if (Object.keys(errors).length) throw new ValidationError(errors);
};
