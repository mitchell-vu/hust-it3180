# Chương 3. Phân tích yêu cầu

## 3.1. Xác định các lớp phân tích

| Nhóm | Lớp biên | Lớp điều khiển | Lớp thực thể |
| --- | --- | --- | --- |
| Cấp tài khoản | Biểu mẫu quản trị tài khoản | Điều khiển tài khoản | Người dùng |
| Lập đợt thu | Biểu mẫu đợt thu | Điều khiển lập khoản thu | Đợt thu, căn hộ, phương tiện, dòng phải thu |
| Ghi nhận nộp | Biểu mẫu thu phí | Điều khiển thu phí | Dòng phải thu, giao dịch |
| Thống kê | Màn hình báo cáo | Điều khiển tổng hợp | Đợt thu, dòng phải thu, giao dịch |
| Dân cư | Màn hình hồ sơ | Điều khiển cư trú | Căn hộ, hộ khẩu, nhân khẩu, đăng ký, lịch sử |
| Thông báo và nhắc nợ (UC-17, UC-18, UC-24, UC-25) | Màn thông báo phí, phiếu in | Điều khiển thông báo | Đợt thu, dòng phải thu, thông báo phí, tài khoản nhận tiền |
| Biên lai và đối soát (UC-19, UC-20, UC-21) | Biên lai, tab Đối soát, tab Theo căn hộ | Điều khiển thu phí, điều khiển tổng hợp | Giao dịch, dòng phải thu, người thu |
| Nhập từ tệp (UC-22, UC-23) | Hộp thoại nhập tệp | Điều khiển nhập dữ liệu | Căn hộ, hộ khẩu, nhân khẩu, lịch sử |
| Thanh toán trực tuyến (UC-26) | Endpoint webhook, tab Thanh toán trực tuyến | Điều khiển thanh toán trực tuyến | Giao dịch trực tuyến, dòng phải thu, giao dịch |

Lớp biên nhận dữ liệu và hiển thị phản hồi, lớp điều khiển điều phối quy tắc của ca sử dụng, lớp thực thể biểu diễn dữ liệu nghiệp vụ.

## 3.2. Biểu đồ trình tự

### Cấp tài khoản (UC-02)

```mermaid
sequenceDiagram
    actor A as Quản trị viên
    participant V as Màn quản trị
    participant C as Điều khiển tài khoản
    participant D as Kho tài khoản
    A->>V: Nhập họ tên, email, mật khẩu, vai trò
    V->>C: Gửi yêu cầu cấp tài khoản
    C->>D: Kiểm tra và lưu tài khoản với mật khẩu băm
    alt Dữ liệu hợp lệ và email chưa dùng
        D-->>C: Tài khoản được tạo
        C-->>V: Làm mới danh sách
    else Dữ liệu sai hoặc email đã dùng
        C-->>V: Hiển thị lỗi
    end
```

### Lập đợt thu (UC-10, UC-15, UC-16)

```mermaid
sequenceDiagram
    actor A as Kế toán
    participant V as Màn khoản thu
    participant C as Điều khiển lập đợt
    participant D as Kho dữ liệu
    A->>V: Chọn loại, kỳ, hạn và thông tin tính phí
    V->>C: Gửi yêu cầu tạo đợt
    C->>D: Kiểm tra loại và kỳ, lưu đợt trong giao dịch
    alt Dịch vụ, quản lý hoặc đóng góp
        C->>D: Đọc căn hộ và tạo dòng phải thu
    else Gửi xe
        C->>D: Đọc xe giao với kỳ và lưu số xe, đơn giá, số phải thu
    else Điện, nước hoặc internet
        C-->>V: Mở đợt để nhập số tiền từng căn
        A->>V: Nhập số tiền theo thông báo
        V->>C: Gửi danh sách theo căn
        C->>D: Kiểm tra và cập nhật dòng phải thu
    end
    C-->>V: Trả chi tiết đợt
```

### Ghi nhận thu phí (UC-11)

```mermaid
sequenceDiagram
    actor A as Kế toán
    participant V as Màn thu phí
    participant C as Điều khiển thu
    participant D as Kho dữ liệu
    A->>V: Chọn căn và nhập tiền nộp
    V->>C: Gửi đợt, căn, số tiền, người nộp
    C->>D: Kiểm tra đợt và khóa dòng phải thu
    C->>D: Đọc tổng đã nộp còn hiệu lực với phí bắt buộc
    alt Phí bắt buộc vượt số còn lại
        C-->>V: Từ chối giao dịch
    else Có thể ghi nhận
        C->>D: Lưu giao dịch trong cùng transaction
        C-->>V: Trả giao dịch và làm mới số dư
    end
```

### Tổng hợp đóng góp (UC-13)

```mermaid
sequenceDiagram
    actor A as Người xem báo cáo
    participant V as Màn báo cáo
    participant C as Điều khiển báo cáo
    participant D as Sổ thu
    A->>V: Chọn kỳ và loại đóng góp
    V->>C: Yêu cầu dữ liệu tổng hợp
    C->>D: Đọc đợt, dòng thu và giao dịch còn hiệu lực
    D-->>C: Số thu theo từng căn
    C-->>V: Tổng đóng góp theo đợt và toàn bộ bộ lọc
    V-->>A: Hiển thị bảng, cho phép xuất CSV
```

### Gửi thông báo và nhắc nợ (UC-17, UC-18, UC-24)

```mermaid
sequenceDiagram
    actor K as Kế toán
    participant V as Màn thông báo phí
    participant C as Điều khiển thông báo
    participant L as Sổ thu
    participant M as Dịch vụ email
    participant D as Kho thông báo
    K->>V: Chọn đợt, các căn và loại (thông báo / nhắc nợ)
    V->>C: Gửi yêu cầu
    C->>L: Lấy số phải thu, đã thu, hạn nộp và email chủ hộ
    alt Không còn căn phải nộp (hoặc không có căn quá hạn khi nhắc nợ)
        C-->>V: Từ chối, báo không có căn để gửi
    else Có căn cần gửi
        loop Mỗi căn
            alt Chủ hộ có email
                C->>M: Gửi thư kèm số còn lại, hạn nộp, nội dung chuyển khoản
                M-->>C: Đã gửi hoặc lỗi
            end
            C->>D: Lưu thông báo (đã gửi / bỏ qua / lỗi)
        end
        C-->>V: Số thư đã gửi, bỏ qua, lỗi
    end
```

### Ghi nhận thanh toán trực tuyến (UC-26)

```mermaid
sequenceDiagram
    participant G as Cổng thanh toán
    participant C as Điều khiển thanh toán trực tuyến
    participant T as Điều khiển thu phí
    participant D as Kho giao dịch trực tuyến
    actor K as Kế toán
    G->>C: Mã giao dịch, số tiền, thời điểm, nội dung, chữ ký
    C->>C: Kiểm tra chữ ký HMAC
    alt Chữ ký sai
        C-->>G: 401
    else Mã giao dịch đã nhận
        C-->>G: Trả bản ghi cũ, không ghi trùng
    else Giao dịch mới
        C->>C: Tách mã đối chiếu BM… trong nội dung
        C->>T: Ghi nộp tiền vào dòng phải thu (khóa dòng, kiểm tra số dư)
        alt Khớp và không vượt số còn phải thu
            T-->>C: Giao dịch nộp tiền nguồn trực tuyến
            C->>D: Lưu trạng thái đã khớp
        else Không tìm thấy hoặc vượt số dư
            C->>D: Lưu trạng thái chưa khớp kèm lý do
        end
        C-->>G: 200
    end
    K->>C: Gán căn và đợt hoặc bỏ qua giao dịch chưa khớp
```

### Nhập hộ khẩu và nhân khẩu từ tệp (UC-23)

```mermaid
sequenceDiagram
    actor Q as Quản lý dân cư
    participant V as Hộp thoại nhập tệp
    participant C as Điều khiển nhập dữ liệu
    participant D as Kho cư trú
    Q->>V: Chọn tệp CSV theo mẫu
    V->>C: Gửi nội dung, chế độ xem trước
    C->>D: Kiểm tra căn tồn tại, mã hộ, CCCD trùng
    C-->>V: Kết quả theo dòng, hộ hợp lệ và hộ bị bỏ
    Q->>V: Xác nhận lưu
    V->>C: Gửi lại tệp, chế độ lưu
    C->>D: Trong một transaction: tạo hộ, nhân khẩu, đặt chủ hộ, ghi biến động
    C-->>V: Số hộ và nhân khẩu đã tạo
```

## 3.3. Biểu đồ lớp phân tích

```mermaid
classDiagram
    class ManKhoanThu
    class DieuKhienLapDot
    class ManThuPhi
    class DieuKhienThu
    class DieuKhienBaoCao
    class DotThu
    class DongPhaiThu
    class GiaoDich
    class CanHo
    class PhuongTien
    class ManThongBao
    class DieuKhienThongBao
    class ThongBaoPhi
    class TaiKhoanNhanTien
    class DieuKhienThanhToanTrucTuyen
    class GiaoDichTrucTuyen
    class DieuKhienNhapTep
    ManKhoanThu ..> DieuKhienLapDot
    ManThuPhi ..> DieuKhienThu
    DieuKhienLapDot ..> DotThu
    DieuKhienLapDot ..> PhuongTien
    DieuKhienThu ..> GiaoDich
    DieuKhienBaoCao ..> DotThu
    DotThu "1" -- "0..*" DongPhaiThu
    CanHo "1" -- "0..*" DongPhaiThu
    CanHo "1" -- "0..*" PhuongTien
    DongPhaiThu "1" -- "0..*" GiaoDich
    ManThongBao ..> DieuKhienThongBao
    DieuKhienThongBao ..> DongPhaiThu
    DieuKhienThongBao ..> TaiKhoanNhanTien
    DongPhaiThu "1" -- "0..*" ThongBaoPhi
    DieuKhienThanhToanTrucTuyen ..> DieuKhienThu
    GiaoDichTrucTuyen "0..1" -- "0..1" GiaoDich
    DieuKhienNhapTep ..> CanHo
```

## 3.4. Biểu đồ thực thể liên kết

```mermaid
erDiagram
    USER ||--o{ REFRESH_TOKEN : co
    USER ||--o{ PASSWORD_RESET_REQUEST : co
    APARTMENT ||--o{ HOUSEHOLD : chua
    HOUSEHOLD ||--o{ RESIDENT : gom
    RESIDENT o|--o| HOUSEHOLD : lam_chu
    RESIDENT o|--o{ STAY : dang_ky
    APARTMENT ||--o{ VEHICLE : dang_ky_gui
    APARTMENT ||--o{ FEE_CHARGE : phai_nop
    FEE ||--o{ FEE_CHARGE : phat_sinh
    FEE_CHARGE ||--o{ FEE_PAYMENT : ghi_nhan
    FEE_CHARGE ||--o{ FEE_NOTICE : thong_bao
    USER ||--o{ FEE_NOTICE : gui
    USER o|--o{ FEE_PAYMENT : thu
    ONLINE_PAYMENT o|--o| FEE_PAYMENT : tao
    USER o|--o{ ONLINE_PAYMENT : xu_ly
    USER o|--o{ PAYMENT_SETTINGS : cap_nhat
```

Một dòng phải thu xác định bởi cặp đợt–căn, có thể có nhiều giao dịch. Một nhân khẩu thuộc một hộ và có thể làm chủ tối đa một hộ. Đăng ký tạm trú của khách có thể dùng thông tin khách mà không liên kết tới nhân khẩu. Mỗi lần gửi thông báo hoặc nhắc nợ thêm một bản ghi thông báo cho dòng phải thu. Một giao dịch trực tuyến đã khớp tạo đúng một giao dịch nộp tiền; giao dịch nộp tiền nhận từ cổng không có người thu. Tài khoản nhận tiền chỉ có một bản ghi. Các bảng độc lập phục vụ nhật ký biến động, thu hồi họ token và cấu hình giá gửi xe được mô tả tại Chương 4.
