# Đề tài Bài tập lớn – Chung cư BlueMoon

## Giới thiệu bài toán

Chung cư BlueMoon tọa lạc ngay ngã tư Văn Phú, được khởi công xây dựng năm 2021 và hoàn thành vào 2023. Chung cư được xây dựng trên diện tích 450m², gồm 30 tầng: tầng 1 làm kiot, 4 tầng đế, 24 tầng nhà ở và 1 tầng penthouse. Khi sở hữu nhà chung cư, hộ gia đình hoặc chủ sở hữu sẽ phải bỏ ra một khoản kinh phí đóng định kỳ để thực hiện vận hành và bảo dưỡng thường xuyên về cơ sở vật chất. Các hoạt động quản lý và thu phí ở chung cư BlueMoon được thực hiện bởi **Ban quản trị chung cư** do nhân dân sinh sống ở đây bầu ra.

Hàng tháng Ban quản trị chung cư lập danh sách các khoản phí cần đóng với mỗi hộ gia đình và gửi thông báo thu tiền. Các khoản phí chung cư gồm nhiều loại:

- **Phí dịch vụ chung cư**: loại phí bắt buộc nộp theo tháng, ban quản lý chung cư dùng để chi trả các việc như: lau dọn vệ sinh và bảo dưỡng các khu vực chung, làm đẹp cảnh quan khu vực chung; thu gom rác thải, bảo dưỡng sân vườn; đảm bảo an ninh... Phí dịch vụ được tính theo diện tích căn hộ sở hữu, hiện dao động từ **2.500 đồng tới 16.500 đồng/m²/tháng**.
- **Phí quản lý chung cư**: cũng là chi phí bắt buộc nộp theo tháng, dùng cho tất cả các hoạt động quản lý cũng như vận hành nhà chung cư. Chi phí này phụ thuộc vào tiêu chuẩn, chất lượng của dự án (chung cư cao cấp, chung cư thường hay nhà chung cư giá rẻ). Với chung cư BlueMoon, phí quản lý ở mức từ **7.000 đồng/m²**.
- **Các khoản đóng góp**: các khoản mà Ban quản trị phối hợp với chính quyền địa phương, tổ dân phố để thực hiện thu (ví dụ quỹ vì người nghèo, quỹ biển đảo, quỹ từ thiện,...). Các khoản này thu theo từng đợt, **không bắt buộc** và thu theo tinh thần tự nguyện.

Ban quản trị hiện đang quản lý việc thu phí theo phương thức thủ công, có sử dụng một số công cụ hỗ trợ như Excel nhưng hiệu quả quản lý chưa cao. Hiện tại Ban quản trị có nhu cầu xây dựng một phần mềm quản lý thu các loại phí tại chung cư BlueMoon.

Ví dụ một mẫu sổ quản lý thu các khoản đóng góp:

> *Hình 1-1: Ví dụ về mẫu giấy tờ thu chi đang thực hiện thủ công*

## Phiên bản v1.0

Các chức năng cơ bản cần xây dựng cho Ban quản trị bao gồm:

- Quản lý thông tin các khoản thu phí, đóng góp.
- Quản lý thu phí của các hộ gia đình.
- Tra cứu, tìm kiếm và một số thông tin thống kê cơ bản giúp Ban quản trị nắm được hiện trạng các khoản thu.

Nhằm giúp các hoạt động quản lý khác ở chung cư được thuận tiện và thông suốt, Ban quản trị muốn xây dựng thêm các chức năng **quản lý thông tin cơ bản về các căn hộ và người dân** đang sinh sống tại BlueMoon. Các chức năng này giúp Ban quản trị có thể cung cấp thông tin (chi tiết về các phòng, thông tin người dân, nhân khẩu trong hộ, các hoạt động biến đổi nhân khẩu, tạm vắng, tạm trú,...) cho cơ quan chức năng khi được yêu cầu.

Các chức năng này chỉ truy cập được sau khi Ban quản trị **đăng nhập** thành công với tài khoản đã cung cấp. Ban quản trị cũng có thể quản lý các thông tin cá nhân và thay đổi mật khẩu đăng nhập.

## Phiên bản v2.0

Ban quản trị muốn xây dựng thêm chức năng quản lý các khoản thu:

- **Phí gửi xe**: thu từng tháng theo thông tin phương tiện đăng ký của người dân:
  - Xe máy: **70.000 đồng/xe/tháng**
  - Ô tô: **1.200.000 đồng/xe/tháng**
- **Chi phí điện, nước, internet**: các khoản phí mà Ban quản trị thu hộ từng tháng theo thông báo từ các công ty cung cấp dịch vụ tương ứng.

## Công nghệ dự kiến

Phần mềm dự kiến được phát triển dưới dạng một ứng dụng web với công nghệ **Java (Spring Boot)** và **ReactJS**, kết nối cơ sở dữ liệu tập trung trên **MySQL Server**.

## Luồng nghiệp vụ cần xử lý

1. Đăng kí tài khoản
2. Tạo khoản thu
3. Thu phí
4. Thống kê các khoản đóng góp
