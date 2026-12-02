# Chương 6. Kiểm thử chương trình

## 6.1. Kiểm thử các chức năng đã thực hiện

Ngày kiểm tra 02/12/2026. Môi trường chạy gồm Node.js 26.13.1 và PostgreSQL 17 trong container tạm, với migration của dự án và dữ liệu seed. Kiểm thử đơn vị dùng Vitest. Kiểm thử chức năng qua HTTP gọi API khởi động bằng entry point của ứng dụng và kiểm tra mã phản hồi, dữ liệu trả về và số liệu sau khi ghi. Các kỹ thuật gồm phân lớp tương đương, kiểm tra giá trị biên trong test đơn vị và tình huống nghiệp vụ theo chuỗi.

### 6.1.1. Tài khoản và dân cư

| Mã | Hành động và đầu vào | Kết quả mong đợi | Thực tế |
| --- | --- | --- | --- |
| API-01 | Đăng nhập ba tài khoản mẫu; gọi danh sách phí khi không token, sau đó bằng token quản lý dân cư | Đăng nhập thành công; trả 401 và 403 tương ứng | Đạt |
| API-02 | Quản trị viên tạo Kế toán với email mới rồi đăng nhập bằng tài khoản mới | API tạo trả 201; tài khoản mới có phiên | Đạt |
| API-03 | Dùng vai trò quản lý dân cư đọc căn hộ, hộ khẩu, nhân khẩu, tạm trú/tạm vắng, biến động và phương tiện | Sáu danh sách trả 200 | Đạt |

### 6.1.2. Khoản thu, ghi nhận và thống kê

| Mã | Hành động và đầu vào | Kết quả mong đợi | Thực tế |
| --- | --- | --- | --- |
| API-04 | Lập phí dịch vụ 3.000 đ/m²; nộp 1.000 đ; thử nộp vượt dư; hủy lần nộp đầu | Số phải thu đúng với diện tích; từ chối khoản vượt dư bằng 409; tổng đã thu về 0 sau hủy | Đạt |
| API-05 | Lập đợt đóng góp, nộp 1.234 đ rồi xem báo cáo của kỳ và loại đóng góp | Tổng đóng góp bằng 1.234 đ; công nợ của loại đóng góp rỗng | Đạt |
| API-06 | Kiểm tra hai đơn giá mặc định, lập phí gửi xe cho kỳ có xe đang gửi | Có danh sách phải thu; tiền từng căn bằng số xe máy × 70.000 + số ô tô × 1.200.000 | Đạt |
| API-07 | Lặp với điện, nước và internet: lập đợt, nhập 45.000 đ cho một căn, ghi nộp đủ | Đợt mới chưa có dòng; sau nhập số phải thu là 45.000 đ và giao dịch được ghi nhận | Đạt |

Unit test của cụm thu phí còn kiểm tra đơn giá, hạn nộp, trùng kỳ, thu vượt dư, hủy một lần, kỳ không có xe và bảo toàn số tiền thu hộ của căn đã nộp.

### 6.1.3. Kiểm thử yêu cầu phi chức năng

| Tiêu chí | Kết quả quan sát |
| --- | --- |
| NFR-01 Quyền truy cập | API-01 xác minh 401 khi thiếu xác thực và 403 khi thiếu quyền |
| NFR-02 Toàn vẹn số tiền | API-04 và API-05 đối chiếu số dư, giao dịch hủy và khoản đóng góp |
| NFR-03 Truy vết | API-03 đọc danh sách biến động; API-04 kiểm tra hủy giao dịch. Chưa chạy toàn bộ chu trình thay đổi hồ sơ qua giao diện |
| NFR-04 Phản hồi giao diện | Chờ kiểm thử thao tác trong trình duyệt |
| NFR-05 Khả năng triển khai | Áp dụng thành công 7 migration, chạy seed và build cả backend lẫn frontend |
| NFR-06 Hiệu năng | Chưa đo tải. Build frontend báo cảnh báo kích thước chunk vượt ngưỡng 500 kB |

### Tổng hợp kết quả thực chạy

| Bộ kiểm tra | Kết quả |
| --- | --- |
| Backend `npm test` | 66/66 đạt, 10 tệp kiểm thử |
| Backend `npm run test:e2e` | 0/1 đạt. Trên PostgreSQL tạm, ca có sẵn gọi `GET /` và kỳ vọng 200 cùng chuỗi “Hello World!”, nhưng ứng dụng hiện trả 404 |
| Kiểm tra chức năng qua API và PostgreSQL tạm | 7/7 kịch bản ở trên đạt |
| Backend và frontend `npm run build` | Cả hai thành công. Frontend có cảnh báo kích thước chunk |

Các kịch bản HTTP xác nhận phần API và cơ sở dữ liệu. Thao tác trình duyệt như nhập CSV, tải báo cáo CSV và chạy đầy đủ các biểu mẫu cần được kiểm tra khi trình diễn.
