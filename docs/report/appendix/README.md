# Phụ lục

## A. Quy ước đọc và xuất sơ đồ

Biểu đồ use case được vẽ dạng SVG theo ký pháp UML với hình người, ellipse, đường kết hợp và ranh giới hệ thống. Các chương còn lại dùng Mermaid cho luồng nghiệp vụ, trình tự, sơ đồ lớp, ERD và chuyển màn hình. Có thể mở báo cáo bằng trình xem Markdown hỗ trợ Mermaid. Khi đưa sang Word hoặc PDF, dùng SVG của use case và xuất các khối Mermaid ra SVG để chữ và đường nối giữ độ sắc nét. PlantUML là lựa chọn phù hợp nếu giảng viên cần nguồn UML dạng văn bản có thể tái tạo.

## B. API theo luồng

Các đường dẫn dưới đây nằm dưới tiền tố `/api/v1`.

| Luồng | Yêu cầu HTTP |
| --- | --- |
| Đăng nhập và cấp tài khoản | `POST /auth/login`, `POST /users` |
| Lập khoản thu | `POST /fees`, `GET /fees/:id` |
| Đồng bộ và nhập số tiền | `POST /fees/:id/charges/sync`, `PUT /fees/:id/charges` |
| Ghi và hủy giao dịch | `POST /fees/:id/payments`, `POST /fees/:id/payments/:paymentId/void` |
| Thống kê đóng góp | `GET /reports/fees?type=contribution&period=2026-11` |
| Xem công nợ và bảng kê | `GET /reports/debts`, `GET /reports/apartments/:apartmentId` |
| Tra cứu biến động | `GET /residence-changes` |
| Phiếu, thông báo và nhắc nợ | `GET /fees/:id/notices`, `POST /fees/:id/notices/send` |
| Tài khoản nhận tiền | `GET /settings/payment`, `PUT /settings/payment` |
| Biên lai | `GET /fees/:id/payments/:paymentId/receipt` |
| Đối soát theo ngày thu | `GET /reports/payments?from=2026-12-01&to=2026-12-31` |
| Bảng kê theo khoảng kỳ | `GET /reports/apartments/:apartmentId?fromPeriod=2026-01&toPeriod=2026-12` |
| Nhập từ tệp | `POST /imports/apartments`, `POST /imports/households` |
| Thanh toán trực tuyến | `POST /payments/webhook`, `GET /online-payments`, `POST /online-payments/:id/assign`, `POST /online-payments/:id/ignore` |

## C. Ví dụ tính nhanh

| Trường hợp | Số tiền |
| --- | --- |
| Căn 72,5 m², phí dịch vụ 5.000 đ/m² | 362.500 đ phải thu |
| Căn đăng ký một xe máy và một ô tô gửi trong kỳ theo mức mặc định | 1.270.000 đ phải thu |
| Hộ đóng góp tự nguyện 100.000 đ | 100.000 đ đã đóng góp, 0 đ công nợ |
| Thông báo thu hộ nước của một căn ghi 85.000 đ | 85.000 đ phải thu |
