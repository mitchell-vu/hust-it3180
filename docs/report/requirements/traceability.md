# Bảng đối chiếu chức năng và use case

**Kết luận ở mức mã nguồn.** Cả hai phiên bản đã có bằng chứng triển khai các nhóm chức năng chính, cùng mười use case mở rộng UC-17 → UC-26. Có hai điểm cần thống nhất khi nghiệm thu: nghĩa của “đăng kí tài khoản” và định dạng bàn giao dữ liệu cư trú theo yêu cầu của cơ quan chức năng.

| Mã | Phiên bản | Yêu cầu và use case | Bằng chứng giao diện / API | Đối chiếu |
| --- | --- | --- | --- | --- |
| UC-01 | 1.0 | Đăng nhập trước khi sử dụng chức năng nghiệp vụ | `/login`, `POST /auth/login`, `RequireAuth`, chính sách API | Có |
| UC-02 | 1.0 | Đăng ký/cấp tài khoản Ban quản trị | `/admin/accounts`, `POST /users` | Có theo mô hình cấp nội bộ. Nếu “đăng kí” được hiểu là tự đăng ký, luồng đó còn thiếu |
| UC-03 | 1.0 | Quản lý thông tin cá nhân | `/account/profile`, `GET/PATCH /me` | Có |
| UC-04 | 1.0 | Thay đổi mật khẩu | `/account/password`, `POST /me/change-password` | Có |
| UC-05 | 1.0 | Quản lý căn hộ và thông tin cơ bản | `/apartments`, CRUD `/apartments` | Có thông tin mã căn, tầng, diện tích, chủ sở hữu và trạng thái |
| UC-06 | 1.0 | Quản lý hộ khẩu và chủ hộ | `/households`, CRUD `/households` | Có |
| UC-07 | 1.0 | Quản lý nhân khẩu và quan hệ với chủ hộ | `/residents`, CRUD `/residents` | Có |
| UC-08 | 1.0 | Quản lý tạm trú, tạm vắng | `/residency`, CRUD `/stays` | Có |
| UC-09 | 1.0 | Tra cứu biến động và cung cấp thông tin cư trú | `/residency`, `GET /residence-changes` và các màn hồ sơ | Có lịch sử và tra cứu. Chưa thấy mẫu xuất hồ sơ cư trú chuyên biệt. Đề bài chưa chỉ định định dạng bàn giao |
| UC-10 | 1.0 | Quản lý phí dịch vụ, phí quản lý và khoản đóng góp | `/fees`, CRUD `/fees`, `POST /fees/:id/charges/sync` | Có kiểm tra đơn giá và lập danh sách theo căn |
| UC-11 | 1.0 | Thu phí của các hộ gia đình | `/collections`, `POST /fees/:id/payments`, API hủy giao dịch | Có ghi nhiều lần nộp, theo dõi số còn phải thu và hủy có lý do |
| UC-12 | 1.0 | Tra cứu số liệu thu và công nợ | `/collections`, `/reports`, `GET /reports/debts`, bảng kê căn | Có lọc và xuất CSV báo cáo tài chính |
| UC-13 | 1.0 | Thống kê các khoản đóng góp | `/reports`, `GET /reports/fees` với loại `contribution` | Có thống kê theo loại/kỳ thu. Kỳ lọc là kỳ đợt thu |
| UC-14 | 2.0 | Quản lý phương tiện đăng ký gửi | `/vehicles`, CRUD `/vehicles` | Có lưu khoảng thời gian gửi theo căn |
| UC-15 | 2.0 | Thu phí gửi xe hàng tháng | `/fees`, loại `parking`, `/settings/parking-rates` | Có, mức mặc định 70.000 đ/xe máy và 1.200.000 đ/ô tô |
| UC-16 | 2.0 | Thu hộ điện, nước và internet theo thông báo | `/fees`, ba loại thu hộ, `PUT /fees/:id/charges` | Có nhập số tiền theo căn hoặc nhập CSV; số liệu do Ban quản trị cung cấp |
| UC-17 | Mở rộng | Gửi thông báo thu phí hàng tháng tới hộ dân | `/notices`, `POST /fees/:id/notices/send` (`kind: notice`), bảng `fee_notices` | Có. Bản hiện tại dùng `ConsoleMailService` ghi thư ra log; cần cấu hình SMTP khi triển khai thật |
| UC-18 | Mở rộng | Lập phiếu thông báo thu phí | `/notices`, `GET /fees/:id/notices?apartmentId=&unpaidOnly=` | Có xem trước, in một phiếu hoặc cả đợt, mỗi căn một trang |
| UC-19 | Mở rộng | In biên lai nộp tiền | `/collections`, tab Đối soát, `GET /fees/:id/payments/:paymentId/receipt`, cột `fee_payments.receipt_no` | Có số biên lai tăng dần, số tiền bằng chữ, dấu “Đã hủy” |
| UC-20 | Mở rộng | Đối soát theo ngày thu thực tế | `/reports` tab Đối soát, `GET /reports/payments?from=&to=&type=` | Có tổng theo ngày, loại phí, người thu và xuất CSV |
| UC-21 | Mở rộng | Lịch sử thu phí của hộ theo khoảng kỳ | `/reports` tab Theo căn hộ, `GET /reports/apartments/:apartmentId?fromPeriod=&toPeriod=` | Có |
| UC-22 | Mở rộng | Nhập căn hộ từ tệp | `/apartments` nút Nhập từ tệp, `POST /imports/apartments` (`dryRun`) | Có kiểm tra theo dòng và tệp mẫu `can-ho-mau.csv` |
| UC-23 | Mở rộng | Nhập hộ khẩu, nhân khẩu từ tệp | `/households` nút Nhập từ tệp, `POST /imports/households` (`dryRun`) | Có lưu theo hộ trong transaction và ghi biến động; tệp mẫu `ho-khau-mau.csv` |
| UC-24 | Mở rộng | Nhắc nợ quá hạn | `/notices`, `POST /fees/:id/notices/send` (`kind: reminder`) | Có, chỉ gửi căn quá hạn còn nợ và đếm số lần nhắc |
| UC-25 | Mở rộng | Mã QR thanh toán | `/notices` Tài khoản nhận tiền, `GET/PUT /settings/payment`, bảng `payment_settings` | Có mã VietQR (EMVCo, CRC-16) sinh tại máy chủ |
| UC-26 | Mở rộng | Ghi nhận thanh toán trực tuyến | `/notices` tab Thanh toán trực tuyến, `POST /payments/webhook`, `GET /online-payments`, gán căn / bỏ qua | Có kiểm tra chữ ký HMAC và chống ghi trùng. Chưa kết nối cổng thật; dùng lệnh giả lập `npm run payment:simulate` |

Trạng thái “Có” thể hiện đường xử lý hiện diện trong mã nguồn. Xem [Chương 6](../testing/README.md) để xác định phạm vi đã chạy thử. Đối chiếu kỹ thuật cho thấy ứng dụng dùng NestJS và PostgreSQL, trong khi đề bài ghi Spring Boot và MySQL là công nghệ dự kiến. Đây là điểm cần xác nhận nếu học phần có tiêu chí bắt buộc về công nghệ.

### Nguồn đối chiếu trong dự án

- [Đề bài](../../requirements.md) và [định tuyến giao diện](../../../frontend/src/app/App.tsx).
- [Thông báo phí](../../../backend/src/modules/notices/notices.service.ts), [thanh toán trực tuyến](../../../backend/src/modules/online-payments/online-payments.service.ts) và [nhập tệp](../../../backend/src/modules/imports/imports.service.ts).
- [Phân quyền](../../../backend/src/modules/authorization/permissions.ts), [nghiệp vụ thu](../../../backend/src/modules/fees/fees.service.ts) và [báo cáo](../../../backend/src/modules/reports/reports.service.ts).
- [Lược đồ dữ liệu](../../../backend/prisma/schema.prisma) và [mô hình trang báo cáo](../../../frontend/src/features/billing/viewmodels/use-reports-view-model.ts).

### Phạm vi cần xác nhận khi nghiệm thu

| Chi tiết trong mô tả bài toán | Phần mềm hiện xử lý |
| --- | --- |
| Gửi thông báo thu hàng tháng | Đã có UC-17, UC-18 và UC-24: lập phiếu, gửi email và nhắc nợ. Kế toán chủ động bấm gửi; chưa có lịch gửi tự động và cần cấu hình máy chủ SMTP thật |
| Cung cấp “chi tiết về các phòng” | Có chi tiết căn hộ. Chưa thấy mô hình riêng cho từng phòng bên trong một căn |
| Đối chiếu khoản thu theo tháng | Báo cáo khoản thu lọc theo kỳ của đợt. Tab Đối soát (UC-20) bổ sung lọc theo ngày ghi nhận giao dịch |
