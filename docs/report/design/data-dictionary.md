# Từ điển dữ liệu

Từ điển tóm tắt các trường nghiệp vụ và khóa của [Prisma schema](../../../backend/prisma/schema.prisma). Các khóa `id` là UUID trừ trường hợp ghi rõ. Các model nghiệp vụ có dấu thời gian tạo hoặc cập nhật theo schema.

| Bảng vật lý | Trường chính, kiểu và kích thước | Toàn vẹn và ý nghĩa |
| --- | --- | --- |
| `users` | `name` varchar(100), `email` varchar(254), `phone` varchar(20) tùy chọn, `password_hash` text, `role` và `status` enum | Email duy nhất. Trạng thái mặc định hoạt động |
| `refresh_tokens` | `id` text, `family_id` text, `user_id` UUID, hạn token/họ token và thời điểm sử dụng timestamptz(3), `claims` JSON tùy chọn | ID là băm token; khóa ngoại người dùng, xóa theo người dùng |
| `revoked_refresh_token_families` | `family_id` text, thời điểm thu hồi và hết hạn timestamptz(3) | Khóa chính là mã họ được thu hồi |
| `password_reset_requests` | `user_id` UUID, `otp_hash` text, `attempts` integer, hạn OTP và token đặt lại timestamptz(3), băm token đặt lại tùy chọn | Khóa ngoại người dùng; băm token đặt lại duy nhất |
| `apartments` | `code` varchar(20), `floor` integer, `area` decimal(8,2), tên chủ varchar(100), điện thoại varchar(20), trạng thái enum | Mã căn duy nhất; diện tích dùng tính phí |
| `households` | `code` varchar(20), `apartment_id` UUID, `head_id` UUID tùy chọn | Mã hộ duy nhất; tham chiếu căn; chủ hộ duy nhất nếu được gán |
| `residents` | `name` varchar(100), `birth_date` date, giới tính và trạng thái enum, `identity` varchar(12), điện thoại varchar(20), email varchar(254), quan hệ varchar(50), `household_id` UUID | Định danh duy nhất nếu có; thuộc một hộ |
| `stays` | Loại enum, `resident_id` UUID tùy chọn, tên khách varchar(100), định danh khách varchar(12), ngày bắt đầu/kết thúc date, địa chỉ và lý do varchar(255) | Tạm trú có thể dùng thông tin khách; liên kết người dân khi có ID |
| `residence_changes` | Loại hồ sơ enum, ID hồ sơ và tác nhân UUID, `before` và `after` JSON, `at` timestamptz(3) | Lưu thay đổi trong transaction của thao tác hồ sơ |
| `vehicles` | `plate` varchar(15), `plate_key` varchar(12), loại enum, ID căn UUID, tên chủ varchar(100), ngày bắt đầu/kết thúc date | Liên kết căn; đối chiếu biển số chuẩn hóa và khoảng thời gian ở nghiệp vụ |
| `parking_rates` | `id` integer, `motorbike` và `car` integer, ID người cập nhật UUID tùy chọn | Bản ghi cấu hình có ID quy ước bằng 1; giá tính bằng VND mỗi xe mỗi tháng |
| `fees` | `name` varchar(120), loại enum, `period` varchar(7), `rate` integer, giá gửi từng loại xe integer tùy chọn, `due_date` date, `description` varchar(500), ID người lập UUID tùy chọn | Kỳ YYYY-MM; loại và kỳ được kiểm tra ở service với phí bắt buộc |
| `fee_charges` | ID đợt và căn UUID, mã căn/hộ varchar(20), tên chủ varchar(100), diện tích decimal(8,2), số phải thu và số xe integer | Cặp ID đợt–căn duy nhất; giữ dữ liệu tại lúc lập |
| `fee_payments` | ID dòng thu UUID, `receipt_no` integer tự tăng, số tiền integer, người nộp varchar(80), ghi chú/lý do hủy varchar(200), thời điểm thu/hủy timestamptz(3), `collected_by_id` UUID tùy chọn, `source` enum `manual`/`online`, ID người hủy UUID | Có tham chiếu dòng phải thu. Số biên lai duy nhất, giữ nguyên khi hủy. Giao dịch nguồn `online` do hệ thống ghi nên không có người thu. Hủy bằng dấu thời gian và lý do để giữ lịch sử |
| `fee_notices` | ID dòng thu UUID, `kind` enum `notice`/`reminder`, `status` enum `sent`/`failed`/`skipped`, `email` varchar(254) tùy chọn, `remaining` integer, `error` varchar(200), ID người gửi UUID, `sent_at` timestamptz(3) | Mỗi lần gửi thông báo hoặc nhắc nợ một bản ghi; xóa theo dòng phải thu. `remaining` là số còn nợ tại lúc gửi |
| `payment_settings` | `id` integer, `bank_bin` varchar(6), `bank_name` varchar(100), `account_no` varchar(19), `account_name` varchar(100), ID người cập nhật UUID tùy chọn | Bản ghi cấu hình có ID quy ước bằng 1; dùng để sinh mã VietQR |
| `online_payments` | `external_id` varchar(100), số tiền integer, `content` varchar(500), `paid_at` và `received_at` timestamptz(3), `status` enum `matched`/`unmatched`/`ignored`, `note` varchar(200), `payment_id` UUID tùy chọn, ID người xử lý UUID và thời điểm xử lý | Mã giao dịch của cổng duy nhất để không ghi trùng. `payment_id` duy nhất: một giao dịch trực tuyến tạo tối đa một giao dịch nộp tiền |

Với phí theo diện tích, số phải thu bằng diện tích nhân đơn giá, làm tròn đến đồng. Với gửi xe, số phải thu là tổng tích giữa số xe và đơn giá theo từng loại. Với thu hộ, số phải thu lấy từ số tiền nhập theo căn. Khoản đóng góp có số phải thu bằng 0 và số đã đóng bằng tổng giao dịch đóng góp còn hiệu lực.

Nội dung chuyển khoản có dạng `BM<10 ký tự hex đầu của ID dòng phải thu> <mã căn>`. Webhook tìm dòng phải thu theo mã này. Nếu tiền tố trùng với nhiều dòng, giao dịch được coi như chưa khớp.
