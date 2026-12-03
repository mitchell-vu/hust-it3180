# Chương 5. Xây dựng chương trình minh họa

## 5.1. Thư viện và công cụ

| Công nghệ | Phiên bản theo dự án | Công dụng |
| --- | --- | --- |
| Node.js | 24 LTS theo hướng dẫn dự án | Chạy backend và công cụ frontend |
| NestJS | 12 | Tổ chức module, REST API và chính sách |
| Prisma | 7.10 | ORM, migration và seed |
| PostgreSQL | 17 Alpine trong Docker Compose | Cơ sở dữ liệu tập trung |
| React | 19 | Xây dựng giao diện |
| Vite | 8 | Máy chủ phát triển và đóng gói giao diện |
| TypeScript | 6 | Kiểm tra kiểu dữ liệu |
| Zod | 4 | Kiểm tra dữ liệu đầu vào ở backend |
| Tailwind CSS, UntitledUI | Tailwind 4, bộ thành phần trong mã nguồn | Kiểu trình bày và điều khiển giao diện |
| Vitest | 4 | Kiểm thử tự động backend |
| Swagger | Tích hợp `@nestjs/swagger` 12 | Khám phá và chạy thử API |
| qrcode | Thư viện npm | Vẽ mã VietQR dạng SVG tại máy chủ (UC-25) |
| node:crypto | Có sẵn trong Node.js | Chữ ký HMAC-SHA256 của webhook thanh toán (UC-26) |

## 5.2. Kết quả chương trình minh họa

Ứng dụng có các màn hình quản trị tài khoản, hồ sơ cư trú, phương tiện, khoản thu, thông báo phí và báo cáo. Backend cung cấp API cho các màn hình, áp dụng quyền và thực thi quy tắc tính phí. Phần mở rộng bổ sung gửi thông báo và nhắc nợ, phiếu in kèm mã VietQR, biên lai, đối soát theo ngày thu, nhập căn hộ và hộ khẩu từ CSV, và ghi nhận thanh toán trực tuyến qua webhook. Dữ liệu seed tạo bốn tài khoản, chín căn hộ và hồ sơ cư trú, phương tiện, khoản thu mẫu để trình diễn. [Chương 6](../testing/README.md) ghi kết quả chạy thử thực tế.

## 5.3. Giao diện minh họa chức năng

![Mock-up quản trị tài khoản, khoản thu, ghi nộp và thống kê](../design/screen-mockups.svg)

| Bước demo | Điều khiển trên màn hình | Kết quả cần quan sát |
| --- | --- | --- |
| Cấp tài khoản | Tài khoản → Tạo tài khoản → nhập email và vai trò | Tài khoản mới xuất hiện; đăng nhập với vai trò đã cấp |
| Lập đợt thu | Khoản thu → Tạo khoản thu → chọn loại và kỳ | Có đợt, hạn nộp và số phải thu từng căn theo loại |
| Thu phí | Thu phí → chọn đợt và căn → ghi nhận nộp | Giao dịch thêm vào lịch sử, số còn lại cập nhật |
| Thống kê đóng góp | Thống kê → tổng hợp → chọn loại đóng góp | Tổng đã đóng góp theo đợt và nút xuất CSV |
| Thu hộ | Khoản thu → mở đợt điện, nước hoặc internet → nhập số tiền | Có số tiền tương ứng theo mã căn |
| In biên lai | Thu phí → lịch sử nộp → Biên lai → In | Biên lai A5 có số biên lai và số tiền bằng chữ |
| Thông báo phí | Thông báo phí → chọn đợt → Xem phiếu / In n phiếu → Gửi thông báo | Phiếu mỗi căn một trang có mã QR; cột “Đã báo · nhắc” tăng |
| Nhắc nợ | Thông báo phí → chọn đợt đã quá hạn → Nhắc nợ quá hạn | Chỉ các căn quá hạn còn nợ nhận thư nhắc |
| Thanh toán trực tuyến | Chạy `npm run payment:simulate -- <số tiền> "<nội dung>"` với nội dung chuyển khoản trên phiếu | Giao dịch nguồn trực tuyến xuất hiện ở Thu phí; giao dịch sai nội dung nằm ở tab Thanh toán trực tuyến để gán căn |
| Đối soát | Thống kê → Đối soát → chọn từ ngày, đến ngày | Tổng theo ngày, loại phí, người thu; xuất CSV |
| Nhập từ tệp | Căn hộ hoặc Hộ khẩu → Nhập từ tệp → chọn tệp mẫu | Bảng lỗi theo dòng, sau xác nhận các dòng hợp lệ được lưu |

Hình trên là mock-up, với dữ liệu minh họa. Các đường dẫn và hành vi được đối chiếu từ định tuyến, ViewModel và API.
