# Chương 6. Kiểm thử chương trình

## 6.1. Kiểm thử các chức năng đã thực hiện

Ngày kiểm tra 02/12/2026; phần mở rộng UC-17 → UC-26 kiểm tra ngày 03/12/2026. Môi trường chạy gồm Node.js 26.13.1 và PostgreSQL 17 trong container tạm, với migration của dự án và dữ liệu seed. Kiểm thử đơn vị dùng Vitest. Kiểm thử chức năng qua HTTP gọi API khởi động bằng entry point của ứng dụng và kiểm tra mã phản hồi, dữ liệu trả về và số liệu sau khi ghi. Các kỹ thuật gồm phân lớp tương đương, kiểm tra giá trị biên trong test đơn vị và tình huống nghiệp vụ theo chuỗi.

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

### 6.1.3. Chức năng mở rộng

Các ca dưới đây được kiểm tra bằng unit test với Vitest và chạy thử trên giao diện với dữ liệu seed.

| Mã | Hành động và đầu vào | Kết quả mong đợi | Thực tế |
| --- | --- | --- | --- |
| EXT-01 (UC-17) | Gửi thông báo cho đợt có căn chủ hộ có email và căn chủ hộ không có email; giả lập một thư lỗi | Ghi đã gửi, bỏ qua, lỗi theo từng căn; lỗi một thư không dừng các thư khác | Đạt |
| EXT-02 (UC-17, UC-24) | Gửi khi các căn đã chọn không còn phải nộp | Từ chối 409 với thông báo không có căn để gửi. Nhắc nợ dùng cùng nhánh khi không có căn quá hạn | Đạt |
| EXT-03 (UC-18, UC-25) | Lập phiếu cho đợt có căn còn nợ khi đã cấu hình tài khoản nhận tiền | Chỉ liệt kê căn còn nợ; mã VietQR mang số còn phải thu và nội dung `BM… <mã căn>`; CRC-16 đúng mẫu chuẩn | Đạt |
| EXT-04 (UC-19) | Mở biên lai của giao dịch; mở biên lai với mã giao dịch của đợt khác | Có số tiền bằng chữ và tên người thu; giao dịch không thuộc đợt bị từ chối | Đạt |
| EXT-05 (UC-20) | Đối soát một khoảng ngày; đảo ngày bắt đầu và kết thúc; khoảng dài hơn 366 ngày | Tổng theo ngày giờ Việt Nam, loại phí và người thu, bỏ giao dịch hủy; hai khoảng sai bị từ chối | Đạt |
| EXT-06 (UC-21) | Xem bảng kê căn theo khoảng kỳ, khoảng mở một đầu và khoảng đảo ngược | Chỉ lấy đợt trong khoảng; khoảng đảo ngược bị từ chối | Đạt |
| EXT-07 (UC-22) | Nhập tệp căn hộ ở chế độ xem trước rồi lưu; tệp thiếu cột bắt buộc | Xem trước không ghi dữ liệu; chỉ lưu dòng hợp lệ và ghi lịch sử; tệp thiếu cột bị từ chối | Đạt |
| EXT-08 (UC-23) | Nhập hộ khẩu có hộ không có chủ hộ, CCCD trùng và một hộ hợp lệ | Hộ có lỗi bị bỏ cả hộ; hộ hợp lệ được tạo với nhân khẩu và chủ hộ | Đạt |
| EXT-09 (UC-26) | Gọi webhook không có chữ ký hoặc sai chữ ký | Trả 401, không lưu giao dịch | Đạt |
| EXT-10 (UC-26) | Gửi chuyển khoản đúng mã đối chiếu; vượt số còn phải thu; thiếu mã đối chiếu; gửi lại cùng mã giao dịch | Giao dịch đúng được ghi nguồn trực tuyến; hai trường hợp sau ở trạng thái chưa khớp kèm lý do; gửi lại trả bản ghi cũ | Đạt |

### 6.1.4. Kiểm thử yêu cầu phi chức năng

| Tiêu chí | Kết quả quan sát |
| --- | --- |
| NFR-01 Quyền truy cập | API-01 xác minh 401 khi thiếu xác thực và 403 khi thiếu quyền |
| NFR-02 Toàn vẹn số tiền | API-04 và API-05 đối chiếu số dư, giao dịch hủy và khoản đóng góp. EXT-09, EXT-10 xác nhận webhook không ghi khi sai chữ ký, không vượt số dư và không ghi trùng |
| NFR-03 Truy vết | API-03 đọc danh sách biến động; API-04 kiểm tra hủy giao dịch. Chưa chạy toàn bộ chu trình thay đổi hồ sơ qua giao diện |
| NFR-04 Phản hồi giao diện | Chờ kiểm thử thao tác trong trình duyệt |
| NFR-05 Khả năng triển khai | Áp dụng thành công 9 migration, chạy seed và build cả backend lẫn frontend |
| NFR-06 Hiệu năng | Chưa đo tải. Build frontend báo cảnh báo kích thước chunk vượt ngưỡng 500 kB |

### Tổng hợp kết quả thực chạy

| Bộ kiểm tra | Kết quả |
| --- | --- |
| Backend `npm test` | 114/114 đạt, 17 tệp kiểm thử (gồm phần mở rộng) |
| Backend `npm run test:e2e` | 0/1 đạt. Trên PostgreSQL tạm, ca có sẵn gọi `GET /` và kỳ vọng 200 cùng chuỗi “Hello World!”, nhưng ứng dụng hiện trả 404 |
| Kiểm tra chức năng qua API và PostgreSQL tạm | 7/7 kịch bản ở trên đạt |
| Backend và frontend `npm run build` | Cả hai thành công. Frontend có cảnh báo kích thước chunk |

Các kịch bản HTTP xác nhận phần API và cơ sở dữ liệu. Phần mở rộng đã được chạy thử trên trình duyệt: in phiếu và biên lai, gửi thông báo (thư ghi ra log), nhập tệp mẫu và giả lập cổng thanh toán. Việc gửi thư qua máy chủ SMTP thật và kết nối cổng thanh toán thật chưa được kiểm thử.
