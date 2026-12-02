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

## 5.2. Kết quả chương trình minh họa

Ứng dụng có các màn hình quản trị tài khoản, hồ sơ cư trú, phương tiện, khoản thu và báo cáo. Backend cung cấp API cho các màn hình, áp dụng quyền và thực thi quy tắc tính phí. Dữ liệu seed tạo bốn tài khoản, chín căn hộ và hồ sơ cư trú, phương tiện, khoản thu mẫu để trình diễn. [Chương 6](../testing/README.md) ghi kết quả chạy thử thực tế.

## 5.3. Giao diện minh họa chức năng

![Mock-up quản trị tài khoản, khoản thu, ghi nộp và thống kê](../design/screen-mockups.svg)

| Bước demo | Điều khiển trên màn hình | Kết quả cần quan sát |
| --- | --- | --- |
| Cấp tài khoản | Tài khoản → Tạo tài khoản → nhập email và vai trò | Tài khoản mới xuất hiện; đăng nhập với vai trò đã cấp |
| Lập đợt thu | Khoản thu → Tạo khoản thu → chọn loại và kỳ | Có đợt, hạn nộp và số phải thu từng căn theo loại |
| Thu phí | Thu phí → chọn đợt và căn → ghi nhận nộp | Giao dịch thêm vào lịch sử, số còn lại cập nhật |
| Thống kê đóng góp | Thống kê → tổng hợp → chọn loại đóng góp | Tổng đã đóng góp theo đợt và nút xuất CSV |
| Thu hộ | Khoản thu → mở đợt điện, nước hoặc internet → nhập số tiền | Có số tiền tương ứng theo mã căn |

Hình trên là mock-up, với dữ liệu minh họa. Các đường dẫn và hành vi được đối chiếu từ định tuyến, ViewModel và API.
