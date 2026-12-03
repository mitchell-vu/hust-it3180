# Kết luận và hướng phát triển

BlueMoon đã liên kết hồ sơ căn hộ với việc lập khoản phải thu, ghi nhận nộp tiền và thống kê. Phiên bản hiện có xử lý phí theo diện tích, đóng góp tự nguyện, phí gửi xe và thu hộ điện, nước, internet. Phần mở rộng bổ sung gửi thông báo và nhắc nợ, phiếu in kèm mã VietQR, biên lai, đối soát theo ngày thu, nhập dữ liệu từ CSV và ghi nhận chuyển khoản tự động qua webhook. Việc chụp thông tin của căn lúc lập đợt và giữ giao dịch đã hủy giúp đối chiếu số liệu giữa các màn hình.

Các nhóm chức năng trong đề bài đều có đường xử lý ở mã nguồn. Khi nghiệm thu cần xác nhận hai nội dung: tài khoản được quản trị viên cấp theo mô hình nội bộ và hồ sơ cư trú được cung cấp qua màn tra cứu. Nếu cần mẫu bàn giao cố định, có thể bổ sung xuất hồ sơ cư trú theo phạm vi được phê duyệt. Hướng phát triển gồm cấu hình máy chủ SMTP thật cho thư thông báo, lịch gửi thông báo tự động hàng tháng, kết nối cổng thanh toán hoặc dịch vụ báo biến động số dư của ngân hàng thật thay cho lệnh giả lập, và nhận tệp Excel bên cạnh CSV.

Nhóm có thể cập nhật ca E2E mẫu để kiểm tra đường dẫn đang được hỗ trợ và duy trì bộ kiểm thử hồi quy cho các luồng thu phí chính. Việc kiểm thử trình duyệt, khả năng sử dụng và tải cần thực hiện theo bộ dữ liệu và tiêu chí nghiệm thu thống nhất.
