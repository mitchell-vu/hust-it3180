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
   └─ residence-changes/   # lịch sử thay đổi hồ sơ dân cư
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
