# Chương 4. Thiết kế chương trình

## 4.1. Thiết kế kiến trúc

```mermaid
flowchart LR
    subgraph FE["Trình duyệt · React"]
        V["View"] --> VM["ViewModel"]
        VM --> R["Repository phía giao diện"]
        R --> H["HTTP client"]
    end
    subgraph BE["Máy chủ · NestJS"]
        G["Xác thực, phân quyền và kiểm tra đầu vào"] --> C["Controller"]
        C --> S["Service"]
        S --> P["Repository hoặc PrismaService"]
    end
    H -->|"JSON qua REST /api/v1"| G
    P --> DB[("PostgreSQL")]
```

Frontend tổ chức theo MVVM và theo nhóm tính năng. ViewModel điều phối biểu mẫu, bộ lọc và bộ đệm truy vấn. Repository giao diện chuyển kiểu dữ liệu và gọi HTTP client. Ở backend, controller nhận dữ liệu, service áp dụng quy tắc nghiệp vụ và Prisma xử lý truy vấn. Quyền ở giao diện quyết định mục nào được mở; chính sách tại API quyết định thao tác nào được chấp nhận.

## 4.2. Thiết kế cơ sở dữ liệu

Xem [từ điển dữ liệu](data-dictionary.md) và [ERD](../analysis/README.md#34-biểu-đồ-thực-thể-liên-kết). Các phép tính tài chính dùng tiền nguyên theo đồng. Diện tích lưu dưới dạng `Decimal(8,2)`. Dòng phải thu giữ mã căn, mã hộ, tên chủ sở hữu và diện tích tại thời điểm hình thành. Phí gửi xe lưu thêm số xe và đơn giá áp dụng. Báo cáo tính lại tổng từ giao dịch chưa hủy. Cặp `(fee_id, apartment_id)` duy nhất giúp giữ một dòng phải thu mỗi căn trong một đợt. Phần mở rộng thêm bảng `fee_notices` lưu lịch sử thông báo, `payment_settings` lưu tài khoản nhận tiền, `online_payments` lưu kết quả từ cổng thanh toán, cùng số biên lai và nguồn ghi nhận trên `fee_payments`.

## 4.3. Thiết kế chi tiết các gói

```mermaid
flowchart LR
    UI["auth, account, user-management"] --> AU["auth, account, users"]
    HD["resident-management"] --> RES["apartments, households, residents, stays, residence-changes, vehicles"]
    BI["billing"] --> FE["fees"]
    BI --> RP["reports"]
    BI --> NO["notices"]
    BI --> OP["online-payments"]
    HD --> IM["imports"]
    GW["Cổng thanh toán"] --> OP
    RP --> LED["fee-ledger"]
    FE --> LED
    NO --> LED
    NO --> ML["mail"]
    OP --> LED
    IM --> CSV["common/csv"]
    AU --> PR["prisma"]
    RES --> PR
    FE --> PR
    RP --> PR
    NO --> PR
    OP --> PR
    IM --> PR
```

Các gói tài khoản quản lý vòng đời phiên và người dùng. Các gói dân cư ghi ảnh chụp thay đổi của hồ sơ. Gói khoản thu thao tác đợt và giao dịch. Gói báo cáo sử dụng cùng logic sổ thu để tổng hợp số liệu. Gói `notices` lập phiếu, sinh mã VietQR và gửi thư qua `mail`. Gói `online-payments` nhận webhook và ghi giao dịch theo cùng quy tắc số dư. Gói `imports` đọc CSV và tạo hồ sơ cư trú hàng loạt.

## 4.4. Thiết kế chi tiết lớp

| Lớp | Trách nhiệm | Cộng tác |
| --- | --- | --- |
| `FeesController` | Nhận và định tuyến yêu cầu về đợt, dòng thu hộ và giao dịch | `FeesService`, schema Zod |
| `FeesService` | Lập đợt và dòng thu, ghi nộp, hủy giao dịch, áp dụng quy tắc theo loại phí | `FeesRepository`, mô-đun sổ thu |
| `FeesRepository` | Thao tác dữ liệu thu phí và chạy transaction | `PrismaService` |
| `ReportsService` | Tổng hợp theo kỳ và loại, liệt kê công nợ và lập bảng kê theo căn | `PrismaService`, mô-đun sổ thu |
| `HouseholdsService` | Điều phối hồ sơ hộ khẩu và kiểm tra điều kiện chỉ định chủ hộ | `HouseholdsRepository` |
| `AuthService` | Xác minh thông tin đăng nhập và xử lý phiên | `UsersRepository`, dịch vụ token |
| `NoticesService` | Lập phiếu thông báo kèm mã VietQR, gửi thông báo hoặc nhắc nợ, lưu kết quả gửi; đọc và lưu tài khoản nhận tiền | `PrismaService`, mô-đun sổ thu, `MailService`, `vietqr` |
| `OnlinePaymentsService` | Kiểm tra chữ ký webhook, chống ghi trùng theo mã giao dịch, tìm dòng phải thu theo mã đối chiếu và ghi nộp tiền; cho kế toán gán căn hoặc bỏ qua | `PrismaService`, `ConfigService` |
| `ImportsService` | Đọc CSV, kiểm tra theo dòng, chế độ xem trước và lưu căn hộ hoặc hộ khẩu, nhân khẩu trong transaction | `PrismaService`, `common/csv`, ghi biến động cư trú |

## 4.5. Sơ đồ lớp chi tiết của cụm thu phí

```mermaid
classDiagram
    class FeesController {
        -FeesService fees
        +create(body, actor)
        +setUtilityAmounts(id, body)
        +collect(actor, id, body)
    }
    class FeesService {
        -FeesRepository fees
        +create(input, actorId)
        +update(id, input)
        +collect(feeId, input, actorId)
        +voidPayment(feeId, paymentId, reason, actorId)
    }
    class FeesRepository {
        +findById(id, tx)
        +findCharge(feeId, apartmentId, tx)
        +paidForCharge(chargeId, tx)
        +createPayment(data, tx)
    }
    class ReportsService {
        -PrismaService prisma
        +fees(filter)
        +debts(filter)
        +statement(apartmentId, filter)
    }
    class PrismaService
    FeesController --> FeesService
    FeesService --> FeesRepository
    FeesRepository --> PrismaService
    ReportsService --> PrismaService
    class OnlinePaymentsService {
        -PrismaService prisma
        +receive(payload, signature)
        +assign(id, feeId, apartmentId, actorId)
        +ignore(id, note, actorId)
    }
    class NoticesService {
        -PrismaService prisma
        -MailService mail
        +notices(feeId, query)
        +send(feeId, input, actorId)
    }
    OnlinePaymentsService --> PrismaService
    NoticesService --> PrismaService
```

Các mũi tên thể hiện đối tượng được sử dụng qua phụ thuộc tiêm vào hàm khởi tạo. Khi ghi tiền, service khóa dòng phải thu trong transaction trước khi đọc tổng đã nộp và tạo giao dịch. Ghi nhận trực tuyến dùng cùng cách khóa nên tiền chuyển khoản và tiền thu tại quầy không làm vượt số còn phải thu.

## 4.6. Thiết kế giao diện

```mermaid
flowchart LR
    L["Đăng nhập"] -->|Thành công| M["Bố cục sau đăng nhập"]
    L --> Q["Quên mật khẩu"]
    Q --> L
    M --> A["Hồ sơ và mật khẩu"]
    M --> U["Quản trị tài khoản"]
    M --> R["Căn hộ, hộ khẩu, nhân khẩu, cư trú, phương tiện"]
    M --> F["Khoản thu"]
    M --> C["Thu phí"]
    M --> T["Thống kê"]
    F --> N["Tạo, sửa hoặc nhập số tiền thu hộ"]
    C --> P["Chi tiết căn, ghi hoặc hủy lần nộp"]
    T --> X["Tổng hợp, công nợ, đối soát, theo căn hộ"]
    M --> NT["Thông báo phí"]
    NT --> NP["Xem, in phiếu; gửi thông báo, nhắc nợ"]
    NT --> OL["Thanh toán trực tuyến: gán căn, bỏ qua"]
    NT --> BK["Tài khoản nhận tiền"]
    C --> RC["Biên lai"]
    R --> IF["Nhập từ tệp CSV"]
```

[Mock-up các màn hình chính](screen-mockups.svg) trình bày cấu trúc điều khiển phục vụ bốn luồng của đề bài.

| Màn hình | Điều khiển chính | Kiểu dữ liệu và hành vi |
| --- | --- | --- |
| Đăng nhập | Email, mật khẩu, nút đăng nhập | Văn bản/email và ô che mật khẩu; hiển thị lỗi khi xác thực thất bại |
| Quản trị tài khoản | Tìm kiếm, bảng tài khoản, nút tạo | Danh sách có vai trò, trạng thái; biểu mẫu cấp tài khoản |
| Hồ sơ cá nhân | Tên, email, số điện thoại | Hiển thị thông tin tài khoản; chỉnh sửa tên và điện thoại |
| Cư trú | Bộ lọc, bảng, nút tạo/sửa | Mã căn, mã hộ, tên, ngày và trạng thái tùy danh sách |
| Khoản thu | Bộ lọc, nút tạo, hộp thoại số tiền | Loại, kỳ, hạn, số nguyên VND; có tệp CSV mẫu cho thu hộ |
| Thu phí | Chọn đợt và căn, nhập người nộp và số tiền | Hiển thị phải thu, đã thu, còn lại; hủy giao dịch bằng lý do |
| Thống kê | Kỳ, loại, căn, tab và nút xuất CSV | Hiển thị tổng hợp, công nợ, đối soát theo khoảng ngày và bảng kê căn theo khoảng kỳ |
| Thông báo phí | Chọn đợt, lọc căn còn nợ, chọn nhiều căn, nút xem/in phiếu, gửi thông báo, nhắc nợ quá hạn | Bảng số phải thu, đã thu, còn lại, cột “Đã báo · nhắc”; phiếu có mã QR, mỗi căn một trang in |
| Thanh toán trực tuyến | Lọc trạng thái, nút gán căn, bỏ qua | Mã giao dịch, số tiền, nội dung, thời điểm; giao dịch chưa khớp kèm lý do |
| Tài khoản nhận tiền | Mã BIN, tên ngân hàng, số tài khoản, tên chủ tài khoản | BIN 6 chữ số, số tài khoản tối đa 19 ký tự |
| Biên lai | Nút in | Khổ A5, số biên lai, số tiền bằng số và bằng chữ, dấu “Đã hủy” nếu có |
| Nhập từ tệp | Chọn tệp, tải tệp mẫu, xác nhận lưu | Bảng lỗi theo dòng; chỉ lưu dòng hoặc hộ hợp lệ |
