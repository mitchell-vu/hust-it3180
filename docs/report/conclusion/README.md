# Kết luận và hướng phát triển

BlueMoon đã liên kết hồ sơ căn hộ với việc lập khoản phải thu, ghi nhận nộp tiền và thống kê. Phiên bản hiện có xử lý phí theo diện tích, đóng góp tự nguyện, phí gửi xe và thu hộ điện, nước, internet. Việc chụp thông tin của căn lúc lập đợt và giữ giao dịch đã hủy giúp đối chiếu số liệu giữa các màn hình.

Các nhóm chức năng trong đề bài đều có đường xử lý ở mã nguồn. Khi nghiệm thu cần xác nhận hai nội dung: tài khoản được quản trị viên cấp theo mô hình nội bộ và hồ sơ cư trú được cung cấp qua màn tra cứu. Nếu cần mẫu bàn giao cố định, có thể bổ sung xuất hồ sơ cư trú theo phạm vi được phê duyệt. Báo cáo tài chính hiện lọc theo kỳ của đợt thu. Nếu cần đối soát dòng tiền theo ngày thực nhận, có thể bổ sung bộ lọc riêng theo ngày ghi giao dịch.

Nhóm có thể cập nhật ca E2E mẫu để kiểm tra đường dẫn đang được hỗ trợ và duy trì bộ kiểm thử hồi quy cho các luồng thu phí chính. Việc kiểm thử trình duyệt, khả năng sử dụng và tải cần thực hiện theo bộ dữ liệu và tiêu chí nghiệm thu thống nhất.
