# Kiến trúc frontend

MVVM + Repository, chia theo **feature**. Mỗi feature (auth, hộ khẩu, khoản thu…) là một thư mục trong `src/features/` có đủ các lớp:

```
src/
├─ core/                     # Dùng chung mọi feature: lỗi (AppError, ValidationError), hàm validate, toast, xuất CSV
│  ├─ http/                  # Gọi API backend bằng axios: apiClient/httpClient (token + tự refresh), tokenStore, ApiError
│  └─ query/                 # QueryClient của TanStack Query (cache dữ liệu server)
├─ components/untitledui/    # UI kit UntitledUI — KHÔNG sửa trực tiếp, xem UNTITLEDUI_CHANGES.md
├─ components/ui/            # Component của app ghép từ UntitledUI (PageHeader, AppModal, ConfirmDialog, Toaster, Skeleton…)
├─ utils/                    # Hàm tiện ích (cx, định dạng ngày, chữ viết tắt cho avatar)
├─ mocks/                    # Dữ liệu giả lập cho phần backend CHƯA có API (thu phí)
├─ app/                      # Routes, layout, sidebar, menu theo quyền (navigation.ts)
└─ features/<feature>/
   ├─ models/                # Kiểu dữ liệu, hằng số, lỗi nghiệp vụ, hàm validate (thuần, không React)
   ├─ repositories/          # Truy cập dữ liệu: interface + bản Mock / Api
   ├─ viewmodels/            # React hooks: state màn hình + hành động; đọc/ghi qua useQuery / useMutation gọi repository
   ├─ views/                 # Component hiển thị, chỉ đọc state và gọi hàm của viewmodel
   ├─ <feature>.container.ts # Chọn implementation cho repository (Mock | Api)
   ├─ <feature>.queries.ts   # Khoá cache TanStack Query của feature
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

## Gọi API backend

Chạy backend (`backend/README.md`) rồi `npm run dev`. Frontend gọi thẳng `VITE_API_URL` (mặc định `http://localhost:3000/api/v1`, xem `.env.example`).
Backend chỉ nhận request từ các origin trong `CORS_ORIGINS` của `backend/.env` (mặc định `http://localhost:5173`), nên Vite được cố định ở cổng 5173.

| Feature                              | Nguồn dữ liệu                                                              |
| ------------------------------------ | -------------------------------------------------------------------------- |
| `auth`, `account`, `user-management` | API thật                                                                   |
| `resident-management`                | API thật: căn hộ, hộ khẩu, nhân khẩu, tạm trú / tạm vắng, lịch sử thay đổi |
| `billing`                            | Mock (lấy danh sách căn hộ thật qua `residenceRepository`)                 |

- Repository gọi `httpClient` (`core/http/http-client.ts`, bọc instance axios `apiClient`); ViewModel và View không biết có API.
- Interceptor của axios gắn access token, gặp 401 thì refresh **một lần** (gộp request đồng thời, khoá giữa các tab vì refresh token chỉ dùng được một lần) rồi gọi lại. Refresh thất bại → `onSessionExpired` → `AuthSession` đưa về trang đăng nhập. Mọi lỗi ra khỏi axios đều đã là `ApiError` / `NetworkError`.
- Token lưu ở `tokenStore`: "Ghi nhớ 30 ngày" → localStorage, không → sessionStorage. Hạn thật của phiên do backend quyết định.
- Lỗi backend có dạng `{ code, message, errors? }`. Repository dùng `translateApiError()` đổi `code` sang lỗi của feature (`INVALID_CREDENTIALS` → `InvalidCredentialsError`…) và `errors` sang `ValidationError` (lỗi dưới từng ô nhập), nên ViewModel giữ nguyên `instanceof` như cũ.
- Model của màn dân cư giữ mọi trường dạng chuỗi (form dùng chung); `ApiResidenceRepository` đổi sang số / null / tên trường của API (`owner` ↔ `ownerName`, `start` ↔ `startDate`…).
- Lịch sử thay đổi của một hồ sơ tải riêng khi mở hồ sơ (`GET /residence-history`), không tải cùng danh sách.
- Quên mật khẩu: backend không cho biết email có tồn tại không, nên màn hình luôn sang bước nhập OTP.

Chuyển nốt một feature sang API: viết `Api<Tên>Repository implements <Tên>Repository`, đổi một dòng trong `<feature>.container.ts`, xoá mock tương ứng.

## TanStack Query

Dữ liệu từ server được cache bằng TanStack Query (`core/query/query-client.ts`, provider ở `src/main.tsx`). ViewModel không tự giữ `useState` cho dữ liệu server nữa:

```ts
const queryClient = useQueryClient();
const recordsQuery = useQuery({ queryKey: residenceKeys.records(), queryFn: () => repository.list() });
const saveMutation = useMutation({
    mutationFn: (input) => repository.save(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: residenceKeys.all }), // tải lại sau khi ghi
});
```

- Khoá cache đặt trong `<feature>.queries.ts` (`residenceKeys`, `userKeys`, `accountKeys`). Ghi xong thì `invalidateQueries` khoá gốc của feature.
- `queryFn` / `mutationFn` luôn gọi **repository**, không gọi axios trực tiếp.
- Mặc định: dữ liệu coi là mới trong 30 giây, không tự tải lại khi quay lại tab, lỗi từ backend không thử lại (mất mạng thì thử 2 lần).
- Đăng nhập / đăng xuất / hết phiên → `queryClient.clear()`, người sau không thấy dữ liệu đã cache của người trước.
- Khi `npm run dev` có nút React Query Devtools ở góc dưới bên trái để xem cache.
- Bảng React Aria nhớ dòng theo object của dòng: ô nào đọc thêm dữ liệu ngoài dòng (vd tên chủ hộ từ danh sách nhân khẩu) thì truyền `dependencies={[data]}` cho `Table.Body`.

## Tài khoản mẫu

Tạo bằng `npm run db:seed` ở backend: `admin@bluemoon.vn` / `Admin@123`, `quanly@bluemoon.vn` / `Manager@123`, `ketoan@bluemoon.vn` / `Ketoan@123`, `levancu@bluemoon.vn` (đã khoá). OTP quên mật khẩu in ra log của backend.

## Dữ liệu mock V1

- Dân cư đã dùng API thật; dữ liệu mẫu nạp bằng `npm run db:seed` ở backend.
- Thu phí lưu tại `bluemoon.mock-db.billing.v2`. Dữ liệu ban đầu gồm phí dịch vụ, phí quản lý, đóng góp tự nguyện và một số lượt thanh toán mẫu (có một giao dịch đã huỷ).
- Khi lập đợt, **mỗi căn hộ** được ghi một dòng phải thu (kể cả căn chưa có hộ khẩu, vì chủ sở hữu vẫn phải đóng phí theo m²). Đơn giá tính theo m² và làm tròn đến đồng. Đóng góp tự nguyện có mức gợi ý và cho phép nộp theo số tiền thực tế.
- Diện tích, mã hộ khẩu và chủ sở hữu được chụp tại lúc lập đợt. Căn hộ thêm sau đó được đưa vào đợt bằng thao tác "Bổ sung căn hộ mới".
- Mỗi đợt có hạn nộp (đóng góp: ngày kết thúc đợt). Căn chưa nộp đủ sau hạn được đánh dấu "Quá hạn".
- Thanh toán ghi người nộp và ghi chú. Giao dịch nhập nhầm được **huỷ kèm lý do** (không xoá) và không còn tính vào số đã thu.
