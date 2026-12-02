# Kiến trúc frontend

MVVM + Repository, chia theo **feature**. Mỗi feature (auth, hộ khẩu, khoản thu…) là một thư mục trong `src/features/` có đủ các lớp:

```
src/
├─ core/                     # Dùng chung mọi feature: lỗi (AppError, ValidationError), hàm validate, toast, xuất CSV
├─ components/untitledui/    # UI kit UntitledUI — KHÔNG sửa trực tiếp, xem UNTITLEDUI_CHANGES.md
├─ components/ui/            # Component của app ghép từ UntitledUI (PageHeader, AppModal, ConfirmDialog, Toaster, Skeleton…)
├─ utils/                    # Hàm tiện ích (cx, định dạng ngày, chữ viết tắt cho avatar)
├─ mocks/                    # "Database" giả lập backend (localStorage); xoá khi có API thật
├─ app/                      # Routes, layout, sidebar, menu theo quyền (navigation.ts)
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

> Không có lớp Service ở frontend: nghiệp vụ thật (tính phí, lập danh sách thu, thống kê…) nằm ở backend NestJS.
> Frontend chỉ validate để báo lỗi sớm cho người dùng, và các quy tắc đó là hàm thuần trong `models/`.

## Thông báo (toast)

Mọi thông báo thành công / lỗi chung đều hiện bằng toast ở góc dưới bên phải, không đặt hộp thông báo trong form.
API theo shadcn/ui, dựng trên Toast của React Aria, giao diện theo notification của UntitledUI.

```ts
import { toast } from "@/core/toast";

toast.add({ type: "success", title: "Đã lưu thông tin cá nhân" });
toast.add({ type: "error", title: "Không lưu được", description: getErrorMessage(error) });
toast.add({ title: "Đã xoá", action: { label: "Hoàn tác", onPress: undo } });
await toast.promise(save(), { loading: "Đang lưu...", success: "Đã lưu", error: "Không lưu được" });
```

- `type`: `success` | `info` (mặc định) | `warning` | `error` | `loading`. Tự ẩn sau 5 giây (`loading` không tự ẩn; `timeout: 0` để giữ lại).
- Lỗi gắn với **một ô nhập** (email sai, mật khẩu ngắn…) vẫn hiện ngay dưới ô đó, không dùng toast.
- Lỗi **tải dữ liệu** của cả màn hình hiện bằng `StatusView` / `EmptyState` kèm nút "Thử lại".

## Các feature hiện có

| Feature               | Màn hình                                                                                 | Ai dùng                       |
| --------------------- | ---------------------------------------------------------------------------------------- | ----------------------------- |
| `auth`                | Đăng nhập, quên mật khẩu, phiên, phân quyền                                              | Tất cả                        |
| `account`             | Tài khoản của tôi: sửa thông tin, đổi mật khẩu                                           | Tất cả người đã đăng nhập     |
| `resident-management` | Căn hộ, hộ khẩu, nhân khẩu, tạm trú / tạm vắng                                           | `residents.manage`            |
| `billing`             | Khoản thu, thu phí theo căn hộ, thống kê (theo khoản, công nợ, bảng kê căn hộ, xuất CSV) | `fees.manage`, `reports.view` |
| `user-management`     | Quản trị tài khoản: tạo, phân quyền, khoá, xoá                                           | Admin (`accounts.manage`)     |

## Phân quyền

Mỗi tài khoản có một vai trò; mỗi vai trò có một tập quyền (`features/auth/models/permission.model.ts`).
Menu và route kiểm tra theo **quyền**, không theo vai trò.

| Vai trò                    | `accounts.manage` | `residents.manage` | `fees.manage` | `reports.view` |
| -------------------------- | :---------------: | :----------------: | :-----------: | :------------: |
| Quản trị viên (`admin`)    |         ✓         |         ✓          |       ✓       |       ✓        |
| Quản lý dân cư (`manager`) |                   |         ✓          |               |       ✓        |
| Kế toán (`accountant`)     |                   |                    |       ✓       |       ✓        |

- Thêm mục menu: khai báo trong `src/app/navigation.ts` kèm `permission`.
- Chặn route: bọc bằng `<RequirePermission permission="..." />` (không đủ quyền → trang 403).
- Trong component: `const { can } = useAuthSession(); can("fees.manage")`.

## Chuyển từ mock sang backend

1. Viết `Api<Tên>Repository implements <Tên>Repository` gọi API NestJS (endpoint dự kiến ghi trong comment của từng interface).
2. Đổi một dòng trong `<feature>.container.ts`.
3. Xoá thư mục `src/mocks/`.

ViewModel và View không phải sửa.

## Tài khoản mẫu (mock)

| Email               | Mật khẩu    | Vai trò        | Trạng thái |
| ------------------- | ----------- | -------------- | ---------- |
| admin@bluemoon.vn   | Admin@123   | Quản trị viên  | Hoạt động  |
| quanly@bluemoon.vn  | Manager@123 | Quản lý dân cư | Hoạt động  |
| ketoan@bluemoon.vn  | Ketoan@123  | Kế toán        | Hoạt động  |
| levancu@bluemoon.vn | Levancu@123 | Kế toán        | Đã khoá    |

- OTP quên mật khẩu: `123456`.
- Dữ liệu lưu ở localStorage key `bluemoon.mock-db.accounts`. Xoá key này để về dữ liệu mẫu ban đầu.

## Dữ liệu mock V1

- Dân cư lưu tại `bluemoon.mock-db.residence`, tự nạp căn hộ, hộ khẩu, nhân khẩu và đăng ký cư trú mẫu khi chưa có dữ liệu.
- Thu phí lưu tại `bluemoon.mock-db.billing.v2`. Dữ liệu ban đầu gồm phí dịch vụ, phí quản lý, đóng góp tự nguyện và một số lượt thanh toán mẫu (có một giao dịch đã huỷ).
- Khi lập đợt, **mỗi căn hộ** được ghi một dòng phải thu (kể cả căn chưa có hộ khẩu, vì chủ sở hữu vẫn phải đóng phí theo m²). Đơn giá tính theo m² và làm tròn đến đồng. Đóng góp tự nguyện có mức gợi ý và cho phép nộp theo số tiền thực tế.
- Diện tích, mã hộ khẩu và chủ sở hữu được chụp tại lúc lập đợt. Căn hộ thêm sau đó được đưa vào đợt bằng thao tác "Bổ sung căn hộ mới".
- Mỗi đợt có hạn nộp (đóng góp: ngày kết thúc đợt). Căn chưa nộp đủ sau hạn được đánh dấu "Quá hạn".
- Thanh toán ghi người nộp và ghi chú. Giao dịch nhập nhầm được **huỷ kèm lý do** (không xoá) và không còn tính vào số đã thu.
