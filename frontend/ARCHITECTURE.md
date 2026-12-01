# Kiến trúc frontend

MVVM + Repository, chia theo **feature**. Mỗi feature (auth, hộ khẩu, khoản thu…) là một thư mục trong `src/features/` có đủ các lớp:

```
src/
├─ core/                     # Dùng chung mọi feature (AppError, ValidationError…)
├─ components/               # UI kit UntitledUI (không chứa logic nghiệp vụ)
├─ app/                      # Routes, layout
└─ features/<feature>/
   ├─ models/                # Kiểu dữ liệu, hằng số, lỗi nghiệp vụ, hàm validate (thuần, không React)
   ├─ repositories/          # Truy cập dữ liệu: interface + bản Mock / Api
   ├─ viewmodels/            # React hooks: state màn hình + hành động, validate rồi gọi repository
   ├─ views/                 # Component hiển thị, chỉ đọc state và gọi hàm của viewmodel
   ├─ <feature>.container.ts # Chọn implementation cho repository (Mock | Api)
   ├─ <feature>.routes.ts    # Đường dẫn + router state
   └─ index.ts               # Public API — nơi khác chỉ import từ đây
```

## Luồng phụ thuộc (một chiều)

```
View → ViewModel → Repository → (Mock | API backend)
          ↓            ↓
              Model
```

| Lớp            | Được làm                                                                                | Không được làm                                   |
| -------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------ |
| **View**       | Render, bắt sự kiện, gọi `vm.xxx()`                                                     | Gọi repository, chứa `useState` nghiệp vụ        |
| **ViewModel**  | Giữ state form, loading, lỗi; điều hướng; gọi hàm validate của model rồi gọi repository | Chứa JSX, tự viết quy tắc validate (đặt ở model) |
| **Repository** | Đọc/ghi dữ liệu (API, localStorage, mock)                                               | Validate form, biết về React                     |
| **Model**      | Kiểu, hằng số, lớp lỗi, hàm validate thuần (`assertValid*` ném `ValidationError`)       | Phụ thuộc lớp nào khác (trừ `core/`)             |

> Không có lớp Service ở frontend: nghiệp vụ thật (tính phí, lập danh sách thu, thống kê…) nằm ở backend Spring Boot.
> Frontend chỉ validate để báo lỗi sớm cho người dùng, và các quy tắc đó là hàm thuần trong `models/`.

## Chuyển từ mock sang backend

1. Viết `ApiAuthRepository implements AuthRepository` gọi Spring Boot.
2. Đổi một dòng trong `auth.container.ts`.

ViewModel và View không phải sửa.

## Tài khoản & dữ liệu mock (feature auth)

| Email                | Mật khẩu  | Vai trò |
| -------------------- | --------- | ------- |
| admin@bluemoon.vn    | Admin@123 | admin   |
| nhanvien@bluemoon.vn | Staff@123 | staff   |

OTP quên mật khẩu: `123456`. Mật khẩu đổi qua "Quên mật khẩu" lưu ở localStorage key `bluemoon.auth.password-overrides` (xoá key để về mật khẩu gốc).
