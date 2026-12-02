# BlueMoon — Backend

NestJS 12 + Prisma 7 + PostgreSQL. API prefix `/api/v1`, Swagger UI ở `/docs`.

## Chạy local

```bash
cp .env.example .env              # rồi điền JWT_SECRET: openssl rand -base64 32
npm install
npm run db:up                     # Postgres trong Docker
npm run db:migrate                # tạo bảng
npm run db:seed                   # tài khoản + căn hộ mẫu
npm run start:dev
```

Mở http://localhost:3000/docs → `POST /auth/login` → copy `accessToken` → **Authorize**.

| Email               | Mật khẩu    | Vai trò              |
| ------------------- | ----------- | -------------------- |
| admin@bluemoon.vn   | Admin@123   | admin                |
| quanly@bluemoon.vn  | Manager@123 | manager              |
| ketoan@bluemoon.vn  | Ketoan@123  | accountant           |
| levancu@bluemoon.vn | Levancu@123 | accountant (bị khoá) |

OTP quên mật khẩu (v1.0 chưa gửi email thật) được in ra log server: `[Mail] ... Mã OTP: 123456`.

## Kiến trúc

Modular monolith, mỗi feature một module; luồng một request:
**Guard xác thực → Guard phân quyền → Pipe validate (zod) → Controller → Service → Repository → Prisma**.

```
src/
├─ main.ts                 # prefix, CORS, Swagger
├─ app.module.ts           # ghép module + guard/pipe/filter toàn cục
├─ config/                 # validate biến môi trường (zod) lúc khởi động
├─ prisma/                 # PrismaService
├─ common/
│  ├─ errors/              # AppException + ErrorCode, helper lỗi Prisma
│  ├─ filters/             # 1 global filter: mọi lỗi → { statusCode, code, message, errors? }
│  ├─ pagination/          # ?page=&pageSize= → { items, total, page, pageSize, totalPages }
│  └─ validation/          # pipe validate + schema dùng chung (email, mật khẩu, SĐT, uuid)
└─ modules/
   ├─ auth/                # đăng nhập, refresh/logout, quên mật khẩu, provider JWT, store refresh token
   ├─ authorization/       # role → permission (giống FE)
   ├─ users/               # bảng users + quản trị tài khoản (admin)
   ├─ account/             # /me: hồ sơ, đổi mật khẩu
   ├─ mail/                # MailService (v1.0: ConsoleMailService)
   ├─ apartments/          # CRUD căn hộ
   ├─ households/          # hộ khẩu
   ├─ residents/           # nhân khẩu
   ├─ stays/               # tạm trú / tạm vắng
   ├─ residence-changes/   # lịch sử thay đổi hồ sơ dân cư
   ├─ vehicles/            # phương tiện gửi theo căn hộ
   ├─ fees/                # khoản thu, đợt thu, thu tiền, huỷ giao dịch, đơn giá gửi xe (+ fee-ledger.ts: tính sổ thu)
   └─ reports/             # thống kê thu phí (chỉ đọc)
```

Mỗi feature module có cùng khuôn:

| File              | Việc                                                               |
| ----------------- | ------------------------------------------------------------------ |
| `*.controller.ts` | Chỉ HTTP: param, gọi 1 hàm service, status code, `@Can()`, Swagger |
| `*.service.ts`    | Nghiệp vụ, ném `AppException` có `code`                            |
| `*.repository.ts` | Query Prisma; không trả password hash ra ngoài                     |
| `*.schemas.ts`    | Zod schema request + response (Swagger sinh từ đây)                |
| `*.mapper.ts`     | Row → response (không trả row thô)                                 |
| `*.policy.ts`     | Ai được làm gì, theo **permission**                                |
| `*.spec.ts`       | Unit test (Vitest)                                                 |

### Xác thực

- `@nestjs/authentication`: global guard (mọi route cần đăng nhập trừ `@Public()`), `PasswordHasher` (scrypt), `TokenService`.
- Access token JWT 15 phút + refresh token **dùng một lần, xoay vòng**. Dùng lại refresh token cũ → thu hồi cả chuỗi (phát hiện token bị đánh cắp).
- "Ghi nhớ 30 ngày" (`remember: true`): phiên sống 30 ngày; không tick: 1 ngày.
- User được load lại từ DB ở mỗi request: khoá / xoá / đổi vai trò có hiệu lực ngay.
- Refresh token lưu trong Postgres (chỉ lưu SHA-256), OTP và reset token cũng chỉ lưu hash.
- Rate limit: đăng nhập 10 lần/phút/IP, quên mật khẩu 3 lần/phút/IP, OTP tối đa 5 lần thử mỗi mã.
- Quên mật khẩu luôn trả 204, kể cả email không tồn tại hoặc bị khoá (không lộ email nào có trong hệ thống).

### Tìm kiếm

`?search=` của căn hộ và tài khoản không phân biệt hoa thường và **không dấu** ("nguyen" khớp "Nguyễn", "do" khớp "Đỗ"), dùng extension `unaccent` của Postgres (migration `unaccent_search`). Thêm bảng/cột tìm kiếm ở `src/common/database/unaccent-search.ts`.

### Phân quyền

`@nestjs/authorization`, **từ chối mặc định**: route nào không có `@Can()` / `@Can.Anyone()` / `@Public()` là 403.

| Vai trò      | `accounts.manage` | `residents.manage` | `fees.manage` | `reports.view` |
| ------------ | :---------------: | :----------------: | :-----------: | :------------: |
| `admin`      |         ✓         |         ✓          |       ✓       |       ✓        |
| `manager`    |                   |         ✓          |               |       ✓        |
| `accountant` |                   |                    |       ✓       |       ✓        |

## API v1.0

| Method | Path                                 | Quyền                                                       |
| ------ | ------------------------------------ | ----------------------------------------------------------- |
| POST   | `/auth/login`                        | public                                                      |
| POST   | `/auth/refresh`                      | public                                                      |
| POST   | `/auth/logout`                       | public (gửi refresh token)                                  |
| GET    | `/auth/me`                           | đã đăng nhập — user + `permissions[]`                       |
| POST   | `/auth/forgot-password`              | public                                                      |
| POST   | `/auth/forgot-password/verify`       | public                                                      |
| POST   | `/auth/reset-password`               | public                                                      |
| GET    | `/me`                                | đã đăng nhập                                                |
| PATCH  | `/me`                                | đã đăng nhập                                                |
| POST   | `/me/change-password`                | đã đăng nhập — trả cặp token mới                            |
| GET    | `/users`                             | `accounts.manage`                                           |
| GET    | `/users/:id`                         | `accounts.manage`                                           |
| POST   | `/users`                             | `accounts.manage`                                           |
| PATCH  | `/users/:id/role`                    | `accounts.manage`                                           |
| PATCH  | `/users/:id/status`                  | `accounts.manage`                                           |
| DELETE | `/users/:id`                         | `accounts.manage`                                           |
| GET    | `/apartments`                        | `residents.manage` hoặc `fees.manage`                       |
| GET    | `/apartments/:id`                    | `residents.manage` hoặc `fees.manage`                       |
| POST   | `/apartments`                        | `residents.manage`                                          |
| PATCH  | `/apartments/:id`                    | `residents.manage`                                          |
| DELETE | `/apartments/:id`                    | `residents.manage` — 409 nếu còn hộ khẩu                    |
| GET    | `/households`                        | `residents.manage`                                          |
| GET    | `/households/:id`                    | `residents.manage`                                          |
| POST   | `/households`                        | `residents.manage`                                          |
| PATCH  | `/households/:id`                    | `residents.manage`                                          |
| DELETE | `/households/:id`                    | `residents.manage` — 409 nếu còn nhân khẩu                  |
| GET    | `/residents`                         | `residents.manage`                                          |
| GET    | `/residents/:id`                     | `residents.manage`                                          |
| POST   | `/residents`                         | `residents.manage`                                          |
| PATCH  | `/residents/:id`                     | `residents.manage`                                          |
| DELETE | `/residents/:id`                     | `residents.manage` — 409 nếu là chủ hộ / còn đăng ký cư trú |
| GET    | `/stays`                             | `residents.manage`                                          |
| GET    | `/stays/:id`                         | `residents.manage`                                          |
| POST   | `/stays`                             | `residents.manage`                                          |
| PATCH  | `/stays/:id`                         | `residents.manage`                                          |
| DELETE | `/stays/:id`                         | `residents.manage`                                          |
| GET    | `/residence-changes?kind=&recordId=` | `residents.manage` — lịch sử một hồ sơ                      |

| GET | `/vehicles?search=&apartmentId=&type=&active=` | `residents.manage` — phương tiện gửi theo căn hộ |
| GET | `/vehicles/:id` | `residents.manage` |
| POST | `/vehicles` | `residents.manage` — 409 nếu biển số đang gửi ở đăng ký khác |
| PATCH | `/vehicles/:id` | `residents.manage` — ngừng gửi: nhập `endDate` |
| DELETE | `/vehicles/:id` | `residents.manage` |
| GET | `/settings/parking-rates` | `fees.manage` — đơn giá gửi xe hiện hành |
| PUT | `/settings/parking-rates` | `fees.manage` — đổi đơn giá cho các đợt lập sau |
| GET | `/fees?type=&period=&search=` | `fees.manage` — đợt thu kèm số liệu tổng hợp |
| GET | `/fees/:id` | `fees.manage` — số liệu từng căn + giao dịch |
| POST | `/fees` | `fees.manage` — lập đợt (ghi số phải thu cho mọi căn) |
| PATCH | `/fees/:id` | `fees.manage` |
| DELETE | `/fees/:id` | `fees.manage` — 409 nếu đã có giao dịch |
| POST | `/fees/:id/charges/sync` | `fees.manage` — bổ sung căn hộ mới |
| PUT | `/fees/:id/charges` | `fees.manage` — thu hộ: lưu số tiền từng căn |
| POST | `/fees/:id/payments` | `fees.manage` — ghi nhận một lần nộp |
| POST | `/fees/:id/payments/:paymentId/void` | `fees.manage` — huỷ giao dịch kèm lý do |
| GET | `/reports/fees?period=&type=` | `reports.view` — tổng hợp theo khoản thu |
| GET | `/reports/debts?period=&type=` | `reports.view` — công nợ, quá hạn lên đầu |
| GET | `/reports/apartments` | `reports.view` — các căn có khoản phải thu |
| GET | `/reports/apartments/:apartmentId?period=&type=` | `reports.view` — bảng kê một căn |

### Quy tắc thu phí

- Lập đợt: ghi một dòng phải thu cho **mọi** căn hộ, chụp lại mã căn, hộ khẩu, chủ sở hữu, diện tích. Phí bắt buộc = m² × đơn giá, làm tròn đến đồng; đóng góp tự nguyện = 0 (chỉ có mức gợi ý).
- Đơn giá phí dịch vụ 2.500–16.500 đ/m², phí quản lý từ 7.000 đ/m². Mỗi loại phí bắt buộc chỉ một đợt mỗi kỳ (khoá advisory theo loại + kỳ nên hai người lập cùng lúc cũng không trùng). Hạn nộp không trước ngày đầu kỳ.
- Đợt đã có giao dịch (kể cả đã huỷ): chỉ sửa được tên, hạn nộp, mô tả; không xoá được. Đổi đơn giá / loại khi chưa có giao dịch thì tính lại số phải thu.
- Thu tiền: phí bắt buộc không được vượt số còn phải thu (khoá dòng phải thu khi kiểm tra); đóng góp nộp bao nhiêu cũng được. Huỷ giao dịch phải có lý do, giao dịch giữ lại và không còn tính vào số đã thu.
- Quá hạn: phí bắt buộc chưa nộp đủ sau hạn nộp (theo ngày giờ Việt Nam). Đóng góp không bao giờ quá hạn.
- **Phí gửi xe:** không nhập đơn giá trong đợt; đơn giá lấy từ `/settings/parking-rates` (mặc định 70.000 đ/xe máy, 1.200.000 đ/ô tô) và được chụp vào đợt. Chỉ căn có phương tiện gửi trong kỳ mới có dòng phải thu, tính **tròn tháng** (xe bắt đầu gửi trước cuối tháng và chưa ngừng trước đầu tháng); số phải thu = số xe máy × đơn giá + số ô tô × đơn giá. Không có xe nào trong kỳ thì không lập được đợt (409 `FEE_NO_VEHICLES`). Đổi kỳ (khi chưa có giao dịch) thì lập lại danh sách theo xe của kỳ mới; "Bổ sung căn hộ mới" thêm căn mới đăng ký xe trong kỳ.
- **Thu hộ điện / nước / internet:** đợt không có đơn giá và lập ra chưa có dòng phải thu; số tiền từng căn lưu bằng `PUT /fees/:id/charges` (thay cho danh sách cũ, căn không có trong danh sách = không phát sinh). Căn đã nộp tiền không được đổi số tiền hay bị bỏ khỏi đợt; dòng đã có giao dịch (kể cả đã huỷ) không xoá được. Lỗi trả về theo id căn hộ. Mỗi loại thu hộ một đợt mỗi kỳ; đổi kỳ giữ số tiền đã nhập.
- **Phương tiện:** biển số Việt Nam (vd 29A-123.45), so trùng sau khi bỏ dấu chấm / gạch / khoảng trắng; một biển số chỉ được một đăng ký đang gửi (khoá advisory theo biển số). Ngừng gửi thì nhập ngày ngừng thay vì xoá. Mọi thay đổi ghi vào lịch sử hồ sơ dân cư.
- Màn thu phí và thống kê dùng chung một hàm tính sổ thu (`src/modules/fees/fee-ledger.ts`) nên số liệu luôn khớp nhau.
- Căn hộ đã có khoản phải thu hoặc phương tiện thì không xoá được (409 `APARTMENT_IN_USE`).

### Quy tắc của cụm dân cư

- Chủ hộ phải là nhân khẩu **đang cư trú** của chính hộ đó. Hộ mới chưa có thành viên nên chưa chọn chủ hộ: thêm thành viên rồi sửa hộ.
- Chủ hộ không được chuyển hộ, đổi trạng thái hay bị xoá khi chưa đổi chủ hộ khác.
- Tạm vắng phải là nhân khẩu trong hệ thống; tạm trú có thể là người ngoài (`guestName`). Các đăng ký của cùng một nhân khẩu không được chồng ngày.
- Không xoá được căn còn hộ khẩu, hộ còn nhân khẩu (kể cả đã chuyển đi / đã mất), nhân khẩu còn đăng ký cư trú: khoá ngoại `ON DELETE RESTRICT`, API trả 409.
- Mọi thao tác thêm / sửa / xoá hồ sơ dân cư (kể cả căn hộ) được ghi vào `residence_changes` trong cùng transaction: ảnh chụp trước/sau, người làm, thời điểm (`recordResidenceChange` trong `residence-changes.repository.ts`). Lịch sử của một hộ khẩu gồm cả thay đổi của các thành viên trong hộ.
- Các quy tắc "kiểm tra rồi ghi" khoá dòng nhân khẩu bằng `SELECT … FOR UPDATE` để hai request đồng thời không cùng lọt qua.

### Lỗi

```json
{
  "statusCode": 409,
  "code": "APARTMENT_CODE_TAKEN",
  "message": "Mã căn hộ đã tồn tại.",
  "errors": { "code": "Mã căn hộ đã tồn tại." }
}
```

`errors` (lỗi theo trường) có ở lỗi validate và các lỗi gắn với một ô nhập. Danh sách mã: `src/common/errors/error-codes.ts`.

## Lệnh

| Lệnh                 | Việc                      |
| -------------------- | ------------------------- |
| `npm run start:dev`  | chạy dev, watch           |
| `npm run db:migrate` | tạo/áp migration (dev)    |
| `npm run db:deploy`  | áp migration (production) |
| `npm run db:seed`    | dữ liệu mẫu               |
| `npm run db:studio`  | Prisma Studio             |
| `npm test`           | unit test                 |
| `npm run lint`       | oxlint                    |
