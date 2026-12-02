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

Xem [từ điển dữ liệu](data-dictionary.md) và [ERD](../analysis/README.md#34-biểu-đồ-thực-thể-liên-kết). Các phép tính tài chính dùng tiền nguyên theo đồng. Diện tích lưu dưới dạng `Decimal(8,2)`. Dòng phải thu giữ mã căn, mã hộ, tên chủ sở hữu và diện tích tại thời điểm hình thành. Phí gửi xe lưu thêm số xe và đơn giá áp dụng. Báo cáo tính lại tổng từ giao dịch chưa hủy. Cặp `(fee_id, apartment_id)` duy nhất giúp giữ một dòng phải thu mỗi căn trong một đợt.

## 4.3. Thiết kế chi tiết các gói

```mermaid
flowchart LR
    UI["auth, account, user-management"] --> AU["auth, account, users"]
    HD["resident-management"] --> RES["apartments, households, residents, stays, residence-changes, vehicles"]
    BI["billing"] --> FE["fees"]
    BI --> RP["reports"]
    RP --> LED["fee-ledger"]
    FE --> LED
    AU --> PR["prisma"]
    RES --> PR
    FE --> PR
    RP --> PR
```

Các gói tài khoản quản lý vòng đời phiên và người dùng. Các gói dân cư ghi ảnh chụp thay đổi của hồ sơ. Gói khoản thu thao tác đợt và giao dịch. Gói báo cáo sử dụng cùng logic sổ thu để tổng hợp số liệu.

## 4.4. Thiết kế chi tiết lớp

| Lớp | Trách nhiệm | Cộng tác |
| --- | --- | --- |
| `FeesController` | Nhận và định tuyến yêu cầu về đợt, dòng thu hộ và giao dịch | `FeesService`, schema Zod |
| `FeesService` | Lập đợt và dòng thu, ghi nộp, hủy giao dịch, áp dụng quy tắc theo loại phí | `FeesRepository`, mô-đun sổ thu |
| `FeesRepository` | Thao tác dữ liệu thu phí và chạy transaction | `PrismaService` |
| `ReportsService` | Tổng hợp theo kỳ và loại, liệt kê công nợ và lập bảng kê theo căn | `PrismaService`, mô-đun sổ thu |
| `HouseholdsService` | Điều phối hồ sơ hộ khẩu và kiểm tra điều kiện chỉ định chủ hộ | `HouseholdsRepository` |
| `AuthService` | Xác minh thông tin đăng nhập và xử lý phiên | `UsersRepository`, dịch vụ token |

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
```

Các mũi tên thể hiện đối tượng được sử dụng qua phụ thuộc tiêm vào hàm khởi tạo. Khi ghi tiền, service khóa dòng phải thu trong transaction trước khi đọc tổng đã nộp và tạo giao dịch.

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
    T --> X["Tổng hợp, công nợ, bảng kê"]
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
| Thống kê | Kỳ, loại, căn, tab và nút xuất CSV | Hiển thị tổng hợp, công nợ và bảng kê căn |
