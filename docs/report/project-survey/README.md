# Chương 1. Khảo sát bài toán

## 1.1. Mô tả yêu cầu bài toán

BlueMoon nằm tại ngã tư Văn Phú, có 30 tầng trên diện tích xây dựng 450 m². Ban quản trị do cư dân bầu quản lý các khoản thu vận hành và bảo dưỡng. Phiên bản 1.0 tập trung vào thu phí, đóng góp, thống kê và hồ sơ cư trú. Phiên bản 2.0 mở rộng sang phương tiện và chi phí điện, nước, internet thu hộ theo tháng.

## 1.2. Khảo sát bài toán

Theo đề bài, Ban quản trị đang quản lý thu phí thủ công với sự hỗ trợ của Excel. Hàng tháng, Ban lập danh sách phải đóng và thông báo cho từng hộ. Mỗi lần nộp cần được ghi nhận để đối chiếu với số phải thu. Khoản đóng góp được tổ chức theo đợt và mang tính tự nguyện. Khi cơ quan chức năng yêu cầu, Ban quản trị tra cứu căn hộ, thành viên, biến động và đăng ký cư trú. Khảo sát này dựa trên mô tả đề bài.

## 1.3. Thông tin cơ bản cho nghiệp vụ

| Đầu vào | Xử lý | Đầu ra |
| --- | --- | --- |
| Căn hộ, diện tích, đơn giá, kỳ thu | Tính phí theo diện tích và làm tròn đến đồng | Danh sách số phải thu từng căn |
| Tên đợt, kỳ, mức gợi ý | Tạo đợt tự nguyện với số bắt buộc bằng 0 | Danh sách theo dõi đóng góp |
| Biển số, loại xe, căn hộ, thời gian gửi | Đếm xe có thời gian gửi giao với kỳ thu và nhân đơn giá | Phí gửi xe từng căn |
| Thông báo điện, nước hoặc internet | Nhập số tiền theo mã căn, trực tiếp hoặc qua CSV | Số tiền thu hộ từng căn |
| Đợt thu, căn hộ, người nộp, số tiền | Kiểm tra số còn phải thu, ghi giao dịch | Lịch sử nộp và số dư |
| Căn hộ, hộ khẩu, nhân khẩu và đăng ký cư trú | Cập nhật quan hệ, lưu lịch sử biến động | Hồ sơ và lịch sử tra cứu |
| Kỳ thu, loại phí, căn hộ | Tổng hợp dòng phải thu và giao dịch còn hiệu lực | Báo cáo khoản thu, công nợ, bảng kê |

## 1.4. Biểu đồ nghiệp vụ và phân cấp chức năng

```mermaid
flowchart LR
    A["Lập đợt thu"] --> B["Xác định số tiền theo từng căn"]
    B --> C["Gửi phiếu thông báo kèm mã QR"]
    C --> D["Hộ nộp tiền"]
    D -->|"Tại quầy"| E["Kế toán ghi giao dịch, in biên lai"]
    D -->|"Chuyển khoản"| G["Cổng thanh toán báo về, hệ thống tự ghi"]
    E --> F["Đối chiếu và tổng hợp"]
    G --> F
    F -->|"Quá hạn còn nợ"| H["Nhắc nợ"]
```

Việc nộp tiền diễn ra bên ngoài phần mềm. Hệ thống lập phiếu, gửi thư thông báo và nhắc nợ, ghi giao dịch do kế toán nhập hoặc do cổng thanh toán báo về.

```mermaid
flowchart TD
    A["Quản lý chung cư BlueMoon"]
    A --> B["Tài khoản"]
    A --> C["Cư trú"]
    A --> D["Khoản thu"]
    A --> E["Báo cáo"]
    B --> B1["Đăng nhập, cấp tài khoản, hồ sơ"]
    C --> C1["Căn hộ, hộ khẩu, nhân khẩu"]
    C --> C2["Tạm trú, tạm vắng, biến động, phương tiện"]
    D --> D1["Lập đợt và xác định số phải thu"]
    D --> D2["Ghi nhận hoặc hủy giao dịch, biên lai"]
    D --> D3["Thông báo, nhắc nợ, mã QR, thanh toán trực tuyến"]
    C --> C3["Nhập căn hộ, hộ khẩu từ tệp"]
    E --> E1["Tổng hợp, công nợ và bảng kê"]
    E --> E2["Đối soát theo ngày thu"]
```

## 1.5. Kế hoạch dự án

| Mốc dự kiến | Công việc | Kết quả bàn giao |
| --- | --- | --- |
| 1 | Khảo sát và thống nhất quy tắc thu | Danh sách yêu cầu và tác nhân |
| 2 | Phân tích nghiệp vụ và mô hình dữ liệu | Use case, sơ đồ trình tự và ERD |
| 3 | Xây dựng xác thực, cư trú và thu phí cơ bản | Luồng v1.0 trên giao diện và API |
| 4 | Bổ sung phương tiện và thu hộ | Luồng v2.0 |
| 5 | Kiểm thử và soạn tài liệu | Kịch bản, kết quả kiểm thử và báo cáo |

| Rủi ro | Ảnh hưởng | Biện pháp |
| --- | --- | --- |
| Mã căn trên thông báo dịch vụ sai hoặc trùng | Ghi sai số tiền thu hộ | Kiểm tra mã căn, đối chiếu danh sách trước khi lưu |
| Điều chỉnh phí sau khi đã thu | Số liệu lịch sử thay đổi | Giới hạn thao tác sửa và lưu dấu giao dịch hủy |
| Tài khoản có quyền vượt nhiệm vụ | Lộ dữ liệu hoặc ghi nhận sai | Đối chiếu quyền ở API và trên giao diện |
| Cơ sở dữ liệu chưa sẵn sàng khi demo | Không chạy được ứng dụng | Kiểm tra kết nối, migration và seed trước buổi trình bày |
