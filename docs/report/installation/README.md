# Chương 7. Hướng dẫn cài đặt và sử dụng

## 7.1. Hướng dẫn cài đặt

Ứng dụng gồm backend API, frontend và PostgreSQL. Khởi động cơ sở dữ liệu và backend trước khi đăng nhập bằng trình duyệt.

## 7.2. Đối tượng, phạm vi sử dụng

Phần mềm dành cho quản trị viên, quản lý dân cư và kế toán của chung cư BlueMoon. Hướng dẫn dưới đây dùng môi trường cục bộ và dữ liệu mẫu.

## 7.3. Yêu cầu cài đặt

Chuẩn bị Git, Node.js 24 LTS và npm, Docker Desktop hoặc PostgreSQL 16 trở lên có extension `unaccent`, cùng trình duyệt hiện đại. Cấu hình Docker Compose dùng PostgreSQL 17. Các cổng mặc định là 5432 cho dữ liệu, 3000 cho API và 5173 cho giao diện. Dự án chưa đo cấu hình phần cứng tối thiểu.

## 7.4. Các bước cài đặt

Từ thư mục gốc của dự án, mở terminal cho backend.

```bash
cd backend
cp .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

Điền giá trị vừa sinh vào `JWT_SECRET` trong `backend/.env`. Để thử thanh toán trực tuyến, sinh thêm một giá trị và điền vào `PAYMENT_WEBHOOK_SECRET` trên một dòng riêng; để trống thì endpoint webhook bị tắt. Kiểm tra thông tin kết nối và khởi động PostgreSQL. Khi cơ sở dữ liệu đã sẵn sàng, áp dụng migration và nạp mẫu.

```bash
npm ci
npm run db:up
npm run db:migrate
npm run db:seed
npm run start:dev
```

Mở terminal thứ hai từ thư mục gốc.

```bash
cd frontend
npm ci
npm run dev
```

Mở `http://localhost:5173`. Có thể kiểm tra API ở `http://localhost:3000/docs`. Khi đổi địa chỉ máy chủ, điều chỉnh `VITE_API_URL` và danh sách origin được phép ở backend. Xem [README dự án](../../../README.md) để cài đặt PostgreSQL trực tiếp hoặc xử lý lỗi cấu hình.

## 7.5. Hướng dẫn sử dụng

1. Chọn tài khoản seed trong README dự án và đăng nhập với quyền cần trình diễn.
2. Với vai trò quản trị viên, vào mục quản trị tài khoản để cấp email, mật khẩu tạm và vai trò cho thành viên.
3. Với vai trò quản lý dân cư, tạo căn hộ, hộ khẩu, nhân khẩu và hồ sơ đăng ký cần thiết. Kiểm tra tab lịch sử sau khi cập nhật.
4. Với vai trò kế toán, chọn **Khoản thu**, tạo đợt cùng kỳ và hạn nộp. Với phí gửi xe, kiểm tra đăng ký và đơn giá. Với thu hộ, mở đợt để nhập số tiền theo thông báo hoặc tệp CSV.
5. Vào **Thu phí**, chọn đợt và căn rồi ghi lần nộp. Nếu ghi nhầm, chọn giao dịch, nhập lý do và xác nhận hủy.
6. Vào **Thống kê**, chọn kỳ và loại khoản thu. Dùng tab công nợ hoặc bảng kê khi cần chi tiết, và xuất CSV để đối chiếu. Tab **Đối soát** lọc giao dịch theo ngày thu thực tế; tab **Theo căn hộ** xem lịch sử một căn theo khoảng kỳ.
7. Vào **Thông báo phí**, nhập **Tài khoản nhận tiền** một lần để phiếu có mã QR. Chọn đợt, xem hoặc in phiếu, bấm **Gửi thông báo**; sau hạn nộp dùng **Nhắc nợ quá hạn**. Bản cài đặt mẫu ghi nội dung thư ra log của backend thay vì gửi thật.
8. Ở màn **Thu phí**, mở **Biên lai** của một lần nộp để in.
9. Để thử thanh toán trực tuyến, chép nội dung chuyển khoản trên phiếu rồi chạy lệnh dưới đây trong thư mục `backend`. Giao dịch không khớp nằm ở tab **Thanh toán trực tuyến** để gán căn hoặc bỏ qua.

```bash
npm run payment:simulate -- 350000 "BM1A2B3C4D5E 1203"
```

10. Ở màn **Căn hộ** hoặc **Hộ khẩu**, chọn **Nhập từ tệp**, tải tệp mẫu (`can-ho-mau.csv`, `ho-khau-mau.csv`), sửa theo dữ liệu thật rồi tải lên. Kiểm tra lỗi theo dòng trước khi xác nhận lưu.
11. Đăng xuất khi kết thúc. Có thể giữ dữ liệu giữa các buổi demo bằng cách dừng tiến trình và dùng lại database đã nạp.
