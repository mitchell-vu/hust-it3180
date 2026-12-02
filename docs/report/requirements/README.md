# Chương 2. Đặc tả yêu cầu bài toán

## 2.1. Giới thiệu và tác nhân

BlueMoon phục vụ Ban quản trị một chung cư. Căn hộ là đơn vị ghi nhận khoản phải thu. Hộ khẩu và nhân khẩu cung cấp ngữ cảnh cư trú. Người dân nộp tiền và nhà cung cấp gửi thông báo là các bên tham gia nghiệp vụ. Người dùng trực tiếp là nhân sự Ban quản trị.

| Tác nhân | Trách nhiệm |
| --- | --- |
| Nhân sự Ban quản trị | Đăng nhập, xem và sửa hồ sơ cá nhân, đổi mật khẩu |
| Quản trị viên | Cấp và quản trị tài khoản, thực hiện nghiệp vụ dân cư, thu phí và xem báo cáo |
| Quản lý dân cư | Quản lý hồ sơ căn hộ, hộ khẩu, nhân khẩu, cư trú và phương tiện; xem báo cáo |
| Kế toán | Quản lý khoản thu, ghi nhận giao dịch và xem báo cáo |

## 2.2. Biểu đồ use case

### 2.2.1. Tổng quan

![Use case tổng quan với bốn tác nhân và ranh giới hệ thống](use-case-overview.svg)

### 2.2.2. Phân rã mức 2

![Use case mức 2 cho thu phí, dân cư, báo cáo và tài khoản](use-case-detail.svg)

Các đường nối cho biết tác nhân được phép thực hiện ca sử dụng. Mũi tên tam giác ở sơ đồ tổng quan chỉ sự chuyên biệt hóa của các vai trò. Ở sơ đồ mức 2, mỗi khung nhóm các ca sử dụng cùng nghiệp vụ, còn mã UC liên kết tới đặc tả và bảng đối chiếu.

## 2.3. Đặc tả use case

Xem [luồng chính, điều kiện và ngoại lệ](use-case-specifications.md) và [bảng đối chiếu yêu cầu](traceability.md).

## 2.4. Yêu cầu phi chức năng

| Mã | Yêu cầu | Tiêu chí đánh giá |
| --- | --- | --- |
| NFR-01 | Bảo vệ chức năng theo phiên và vai trò | Người chưa đăng nhập bị từ chối tại chức năng bảo vệ. Tài khoản thiếu quyền không gọi được API tương ứng |
| NFR-02 | Toàn vẹn số liệu thu | Khoản bắt buộc không thu vượt số dư; giao dịch hủy còn trong lịch sử nhưng bị loại khỏi tổng đã thu |
| NFR-03 | Truy vết hồ sơ và giao dịch | Xem lại trạng thái trước/sau của hồ sơ thay đổi và lý do hủy giao dịch |
| NFR-04 | Tính nhất quán của giao diện | Biểu mẫu hiển thị lỗi đầu vào; màn danh sách thể hiện trạng thái tải và dữ liệu rỗng |
| NFR-05 | Khả năng triển khai lại | Có tệp cấu hình mẫu, migration, seed và hướng dẫn chạy hai tiến trình |
| NFR-06 | Hiệu năng và khả năng sử dụng | Giao diện tải được danh sách có lọc trên dữ liệu trình diễn. Cần thống nhất quy mô dữ liệu và ngưỡng thời gian trước khi kiểm thử tải |
