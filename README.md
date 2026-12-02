# BlueMoon — Quản lý chung cư

Đồ án IT3180. Gồm hai phần chạy riêng:

| Thư mục     | Công nghệ                            | Chạy ở                |
| ----------- | ------------------------------------ | --------------------- |
| `backend/`  | NestJS 12, Prisma 7, PostgreSQL      | http://localhost:3000 |
| `frontend/` | React 19, Vite, Tailwind, UntitledUI | http://localhost:5173 |

Frontend gọi backend theo URL trong biến `VITE_API_URL` (mặc định `http://localhost:3000/api/v1`, không cần cấu hình gì), nên **phải bật backend trước** thì mới đăng nhập được.

## 1. Cài trước

- **Node.js 24 LTS** (tối thiểu 22). Dùng nvm thì chạy `nvm install` rồi `nvm use` trong thư mục `frontend/` (đọc file `.nvmrc`).
- **Docker Desktop** để chạy PostgreSQL. Nếu không muốn dùng Docker, xem [mục 5](#5-không-dùng-docker).
- Git.

Kiểm tra:

```bash
node -v
```

```bash
docker -v
```

## 2. Chạy lần đầu

### Backend

```bash
cd backend
```

**a) Tạo file cấu hình.** Copy `.env.example` thành `.env`:

```bash
cp .env.example .env
```

Trên Windows (CMD) dùng `copy .env.example .env`.

**b) Tạo khoá ký token.** Chạy lệnh sau, rồi dán kết quả vào dòng `JWT_SECRET=` trong file `.env` (thay chữ `replace_with_...`):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Các biến khác trong `.env` để nguyên là chạy được.

**c) Cài thư viện, bật database, tạo bảng, nạp dữ liệu mẫu:**

```bash
npm install
```

```bash
npm run db:up
```

```bash
npm run db:migrate
```

```bash
npm run db:seed
```

- `db:up` chạy PostgreSQL trong Docker (container tên `db`, cổng 5432). Đợi vài giây cho database khởi động xong rồi mới chạy lệnh sau.
- `db:migrate` tạo các bảng.
- `db:seed` tạo 4 tài khoản và 9 căn hộ mẫu. Chạy lại nhiều lần cũng không bị trùng.

**d) Chạy server:**

```bash
npm run start:dev
```

Thấy dòng `API: http://localhost:3000/api/v1 · Swagger: http://localhost:3000/docs` là xong. Để nguyên terminal này.

### Frontend

Mở **terminal thứ hai**:

```bash
cd frontend
```

```bash
npm install
```

```bash
npm run dev
```

Mở http://localhost:5173 và đăng nhập bằng một tài khoản ở mục 3.

Backend chạy ở địa chỉ khác `http://localhost:3000` thì tạo file `frontend/.env` (copy từ `frontend/.env.example`) và sửa đúng một dòng `VITE_API_URL`, rồi chạy lại `npm run dev`.

## 3. Tài khoản mẫu

| Email               | Mật khẩu    | Vai trò        | Được làm                                      |
| ------------------- | ----------- | -------------- | --------------------------------------------- |
| admin@bluemoon.vn   | Admin@123   | Quản trị viên  | Tất cả, kể cả quản trị tài khoản              |
| quanly@bluemoon.vn  | Manager@123 | Quản lý dân cư | Căn hộ, hộ khẩu, nhân khẩu, tạm trú, thống kê |
| ketoan@bluemoon.vn  | Ketoan@123  | Kế toán        | Khoản thu, thu phí, thống kê                  |
| levancu@bluemoon.vn | Levancu@123 | Kế toán        | Tài khoản đã bị khoá, không đăng nhập được    |

**Quên mật khẩu:** bản v1.0 chưa gửi email thật. Mã OTP 6 số được in ra **terminal đang chạy backend**, dạng `[Mail] ... Mã OTP: 123456`.

## 4. Những lần sau

Mở Docker Desktop, rồi chạy:

| Terminal 1 (`backend/`)                  | Terminal 2 (`frontend/`) |
| ---------------------------------------- | ------------------------ |
| `npm run db:up` (nếu database chưa chạy) | `npm run dev`            |
| `npm run start:dev`                      |                          |

Sau khi `git pull`, nếu có migration mới thì chạy thêm `npm run db:migrate` trong `backend/`. Nếu `package.json` thay đổi thì chạy lại `npm install` ở thư mục tương ứng.

Tắt database: `npm run db:down`. Dữ liệu vẫn còn cho lần sau.

## 5. Không dùng Docker

Tự cài PostgreSQL **16 trở lên**; gói cài phải có các extension đi kèm (contrib), vì backend dùng extension `unaccent` để tìm kiếm không dấu. Bản cài chính thức trên Windows/macOS đã có sẵn.

Tạo user và database:

```sql
CREATE USER bluemoon WITH PASSWORD 'change_me';
CREATE DATABASE bluemoon OWNER bluemoon;
```

Sửa `DATABASE_URL` trong `backend/.env` cho khớp (user, mật khẩu, cổng), rồi làm tiếp từ `npm run db:migrate` ở mục 2, bỏ qua `npm run db:up`.

## 6. Lỗi hay gặp

| Hiện tượng                                                                                                                  | Cách xử lý                                                                                                                                                                   |
| --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend báo `Biến môi trường không hợp lệ ... JWT_SECRET`                                                                   | Chưa điền `JWT_SECRET`, hoặc khoá ngắn hơn 32 ký tự. Làm lại bước 2b.                                                                                                        |
| Seed / backend báo `Cannot read properties of undefined (reading 'findUnique')` (hoặc thiếu bảng nào đó trong `prisma.xxx`) | Prisma client cũ, chưa generate lại sau khi pull schema mới. Trong `backend/` chạy `npx prisma generate` (từ giờ `npm run db:migrate` và `npm run db:seed` tự làm bước này). |
| Backend báo `DatabaseNotReachable` / `Can't reach database server`                                                          | Database chưa chạy: mở Docker Desktop rồi chạy `npm run db:up`.                                                                                                              |
| `db:up` báo cổng 5432 đã bị chiếm                                                                                           | Máy đang có PostgreSQL khác chạy. Tắt nó đi, hoặc đổi `POSTGRES_PORT=5433` **và** cổng trong `DATABASE_URL` thành `5433`.                                                    |
| Frontend báo "Không kết nối được máy chủ"                                                                                   | Backend chưa chạy, hoặc `VITE_API_URL` trỏ sai địa chỉ.                                                                                                                      |
| `npm run dev` báo cổng 5173 đã bị chiếm                                                                                     | Đang có một Vite khác chạy, tắt nó đi. Frontend phải chạy đúng cổng 5173 vì backend chỉ cho phép (CORS) origin `http://localhost:5173`.                                      |
| Đăng nhập báo "Bạn thao tác quá nhanh"                                                                                      | Giới hạn 10 lần đăng nhập mỗi phút. Đợi 1 phút.                                                                                                                              |
| Muốn xoá sạch dữ liệu làm lại từ đầu                                                                                        | Trong `backend/`: `npx prisma migrate reset` (**xoá toàn bộ dữ liệu**), rồi `npm run db:seed`.                                                                               |

## 7. Lệnh khác

Trong `backend/`:

| Lệnh                | Việc                                                  |
| ------------------- | ----------------------------------------------------- |
| `npm test`          | Chạy unit test                                        |
| `npm run lint`      | Kiểm tra code                                         |
| `npm run db:studio` | Mở Prisma Studio để xem/sửa dữ liệu trong trình duyệt |
| `npm run build`     | Build bản production vào `dist/`                      |

Trong `frontend/`:

| Lệnh             | Việc                              |
| ---------------- | --------------------------------- |
| `npm run build`  | Kiểm tra kiểu + build vào `dist/` |
| `npm run lint`   | Kiểm tra code                     |
| `npm run format` | Format code bằng Prettier         |

**Thử API không cần frontend:** mở http://localhost:3000/docs (Swagger). Gọi `POST /auth/login`, copy `accessToken`, bấm **Authorize** rồi dán vào; sau đó thử được mọi API.

## 8. Tài liệu thêm

- [`backend/README.md`](backend/README.md): kiến trúc backend, danh sách API, phân quyền, format lỗi.
- [`frontend/ARCHITECTURE.md`](frontend/ARCHITECTURE.md): kiến trúc frontend (MVVM), cách gọi API, phần nào còn dùng dữ liệu giả.

**Trạng thái v1.0:** mọi màn hình (đăng nhập, tài khoản, quản trị tài khoản, cụm dân cư, thu phí, thống kê) đều dùng API thật; frontend không còn dữ liệu giả.
