# Use case đề xuất cho các tính năng mở rộng

Các use case dưới đây ban đầu là **đề xuất** và nay đã có trong mã nguồn (bảng ngay dưới). Mã được đánh tiếp sau UC-16, là các use case đã triển khai của phiên bản 1.0 và 2.0 theo [đề bài](requirements.md). Khi một use case được triển khai, chuyển nó sang bảng đặc tả use case chính và bảng đối chiếu chức năng của báo cáo.

**Đã triển khai đủ UC-17 → UC-26:**

| Use case | Backend | Frontend |
| --- | --- | --- |
| UC-17 Gửi thông báo thu phí | `POST /fees/:id/notices/send` (`kind: notice`), bảng `fee_notices`, `MailService.sendFeeNotice` (bản console, chưa có SMTP) | Màn "Thông báo phí", nút "Gửi thông báo" |
| UC-18 Lập phiếu thông báo | `GET /fees/:id/notices` (cả đợt hoặc `apartmentId`) | "Xem phiếu", "In n phiếu" (mỗi căn một trang in) |
| UC-19 In biên lai | `GET /fees/:id/payments/:paymentId/receipt`, cột `fee_payments.receipt_no` | Màn Thu phí và tab Đối soát |
| UC-20 Đối soát theo ngày thu | `GET /reports/payments?from=&to=&type=` (ngày theo giờ Việt Nam, tối đa 366 ngày) | Tab "Đối soát" của màn Thống kê, xuất CSV |
| UC-21 Lịch sử thu phí của hộ | `fromPeriod`, `toPeriod` cho `GET /reports/apartments/:apartmentId` | Tab "Theo căn hộ" |
| UC-22 Nhập căn hộ từ tệp | `POST /imports/apartments` (`dryRun` kiểm tra, rồi lưu dòng hợp lệ) | Nút "Nhập từ tệp" màn Căn hộ, tệp mẫu `samples/can-ho-mau.csv` |
| UC-23 Nhập hộ khẩu, nhân khẩu | `POST /imports/households` (mỗi hộ đúng một chủ hộ, hộ có dòng lỗi thì bỏ cả hộ, ghi lịch sử biến động) | Nút "Nhập từ tệp" màn Hộ khẩu, tệp mẫu `samples/ho-khau-mau.csv` |
| UC-24 Nhắc nợ quá hạn | `POST /fees/:id/notices/send` (`kind: reminder`, chỉ căn quá hạn), đếm số lần đã nhắc | Nút "Nhắc nợ quá hạn", cột "Đã báo · nhắc" |
| UC-25 Mã QR thanh toán | `GET/PUT /settings/payment` (bảng `payment_settings`), mã VietQR (EMVCo, CRC-16) sinh tại máy chủ, nội dung chuyển khoản `BM<10 hex> <mã căn>` | "Tài khoản nhận tiền", QR trên phiếu |
| UC-26 Ghi nhận thanh toán trực tuyến | `POST /payments/webhook` (HMAC-SHA256, `PAYMENT_WEBHOOK_SECRET`, không ghi trùng `externalId`), bảng `online_payments`, `GET /online-payments`, gán căn / bỏ qua | Tab "Thanh toán trực tuyến"; giả lập cổng: `npm run payment:simulate -- <số tiền> "<nội dung>"` |

## Tác nhân bổ sung

| STT | Tên tác nhân | Mô tả tác nhân |
| --- | --- | --- |
| 1 | Hộ dân | Tác nhân phụ, không đăng nhập hệ thống. Nhận thông báo thu phí, biên lai và mã QR thanh toán qua email hoặc bản in |
| 2 | Dịch vụ email | Hệ thống ngoài nhận yêu cầu gửi thư. Dự án đã có mô-đun `mail` dùng cho OTP quên mật khẩu |
| 3 | Cổng thanh toán | Hệ thống ngoài (ví dụ VNPay sandbox) xử lý thanh toán trực tuyến và gửi kết quả về hệ thống |

Quyền của tác nhân trong hệ thống giữ nguyên: Kế toán và Quản trị viên có quyền `fees.manage`, Quản lý dân cư và Quản trị viên có quyền `residents.manage`, cả ba vai trò có quyền `reports.view`.

## Danh sách use case

### Nhóm điểm cộng

| STT | Mã usecase | Tên usecase | Mô tả usecase | Tác nhân tương tác | Độ phức tạp |
| --- | --- | --- | --- | --- | --- |
| 1 | UC-17 | Gửi thông báo thu phí | Chọn đợt thu, lọc các căn còn phải thu, xem trước nội dung và gửi email thông báo số phải thu, hạn nộp tới chủ hộ. Ghi lại thời điểm gửi và kết quả gửi từng căn | Kế toán, Quản trị viên; Hộ dân, Dịch vụ email (phụ) | Phức tạp |
| 2 | UC-18 | Lập phiếu thông báo thu phí | Sinh phiếu thông báo PDF hoặc trang in cho một căn hoặc cả đợt: mã căn, chủ hộ, các khoản phải thu, đã thu, còn lại, hạn nộp | Kế toán, Quản trị viên | Trung bình |
| 3 | UC-19 | In biên lai nộp tiền | Sau khi ghi nhận một lần nộp, xem và in biên lai có số biên lai, người nộp, số tiền bằng số và bằng chữ, người thu, thời điểm thu. Biên lai của giao dịch đã hủy hiển thị dấu "Đã hủy" | Kế toán, Quản trị viên | Trung bình |
| 4 | UC-20 | Đối soát theo ngày thu thực tế | Lọc giao dịch theo khoảng ngày ghi nhận (không theo kỳ của đợt), xem tổng tiền thu theo ngày, theo loại phí và theo người thu, xuất CSV | Kế toán, Quản trị viên, Quản lý dân cư | Trung bình |
| 5 | UC-21 | Tra cứu lịch sử thu phí của hộ | Chọn căn hoặc mã hộ và khoảng tháng/năm, xem từng kỳ: các khoản phải thu, đã nộp, còn nợ và các lần nộp | Kế toán, Quản trị viên, Quản lý dân cư | Đơn giản |
| 6 | UC-22 | Nhập căn hộ từ tệp | Tải tệp CSV/Excel theo mẫu, hệ thống kiểm tra từng dòng (mã căn trùng, diện tích, tầng, trạng thái), hiển thị lỗi theo dòng; người dùng xác nhận để lưu các dòng hợp lệ | Quản lý dân cư, Quản trị viên | Phức tạp |
| 7 | UC-23 | Nhập hộ khẩu và nhân khẩu từ tệp | Tải tệp theo mẫu gồm mã hộ, mã căn, thông tin nhân khẩu và quan hệ với chủ hộ; kiểm tra căn tồn tại, định danh trùng, mỗi hộ đúng một chủ hộ; xem trước rồi lưu trong một transaction và ghi lịch sử biến động | Quản lý dân cư, Quản trị viên | Phức tạp |

### Nhóm tùy chọn

| STT | Mã usecase | Tên usecase | Mô tả usecase | Tác nhân tương tác | Độ phức tạp |
| --- | --- | --- | --- | --- | --- |
| 8 | UC-24 | Nhắc nợ quá hạn | Liệt kê các căn đã quá hạn nộp và còn nợ theo đợt, gửi email nhắc nợ hàng loạt hoặc từng căn, ghi số lần đã nhắc | Kế toán, Quản trị viên; Hộ dân, Dịch vụ email (phụ) | Trung bình |
| 9 | UC-25 | Tạo mã QR thanh toán | Sinh mã VietQR theo số còn phải thu của căn trong đợt, nội dung chuyển khoản chứa mã đợt và mã căn để đối chiếu; mã được đính kèm trong phiếu thông báo | Kế toán, Quản trị viên; Hộ dân (phụ) | Trung bình |
| 10 | UC-26 | Ghi nhận thanh toán trực tuyến | Cổng thanh toán gửi kết quả giao dịch về hệ thống; hệ thống kiểm tra chữ ký, số tiền và số còn phải thu rồi tự ghi giao dịch nộp tiền. Giao dịch không khớp được đưa vào danh sách chờ Kế toán xử lý | Cổng thanh toán; Kế toán (xử lý ngoại lệ) | Phức tạp |

## Quan hệ giữa các use case

| Quan hệ | Giải thích |
| --- | --- |
| UC-17 `<<include>>` UC-18 | Email thông báo đính kèm phiếu thông báo được sinh từ UC-18 |
| UC-24 `<<include>>` UC-18 | Email nhắc nợ dùng lại phiếu thông báo với số còn nợ tại thời điểm nhắc |
| UC-19 `<<extend>>` UC-11 | Sau bước ghi nhận nộp tiền, người dùng có thể chọn in biên lai |
| UC-20 `<<extend>>` UC-12 | Thêm cách lọc theo ngày thu vào màn tra cứu thu phí |
| UC-21 `<<extend>>` UC-12 | Thêm cách xem theo hộ và khoảng thời gian vào màn tra cứu thu phí |
| UC-22 `<<extend>>` UC-05 | Nhập hàng loạt thay cho tạo từng căn |
| UC-23 `<<extend>>` UC-06, UC-07 | Nhập hàng loạt thay cho tạo từng hộ và từng nhân khẩu |
| UC-25 `<<extend>>` UC-18 | Phiếu thông báo có thể kèm mã QR |
| UC-26 `<<include>>` UC-11 | Ghi giao dịch tự động dùng cùng quy tắc kiểm tra số dư của UC-11 |

## Dữ liệu và API cần bổ sung

| Use case | Thay đổi dự kiến |
| --- | --- |
| UC-17, UC-24 | Bảng `fee_notices` (đợt, căn, loại thông báo, email nhận, thời điểm gửi, trạng thái, lỗi). Hàm gửi mới trong `MailService`. Email nhận lấy từ nhân khẩu là chủ hộ |
| UC-18, UC-25 | API trả phiếu thông báo của một căn hoặc cả đợt; cấu hình tài khoản ngân hàng nhận tiền cho VietQR |
| UC-19 | Thêm số biên lai tăng dần cho `fee_payments`; API lấy dữ liệu biên lai theo giao dịch |
| UC-20 | Thêm bộ lọc `from`, `to` theo `paid_at` cho API báo cáo giao dịch |
| UC-21 | Thêm khoảng kỳ `fromPeriod`, `toPeriod` cho API bảng kê theo căn |
| UC-22, UC-23 | API nhận tệp, trả kết quả kiểm tra theo dòng (chế độ xem trước) và API xác nhận lưu |
| UC-26 | Endpoint nhận kết quả từ cổng thanh toán, bảng `online_payments` lưu mã giao dịch của cổng và trạng thái khớp |
