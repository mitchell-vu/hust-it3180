# Nhật ký thay đổi trên component UntitledUI

Các file trong `src/components/`, `src/hooks/`, `src/providers/`, `src/utils/`, `src/styles/` được cài bằng CLI của UntitledUI
(`npx untitledui@latest add <tên>`). Quy ước của nhóm:

1. **Không sửa trực tiếp** các file này. Cần khác đi thì ghép (compose) từ các mảnh của thư viện trong `src/app/`, `src/shared/ui/` hoặc `src/features/*/views/`.
2. Nếu **bắt buộc phải sửa**, ghi lại vào file này: file nào, sửa gì, vì sao, và đánh dấu `[BlueMoon]` trong comment ở chỗ sửa.
3. ⚠️ CLI **ghi đè** file khi cài component khác có dùng chung file đó. Sau mỗi lần `untitledui add`, chạy `git diff src/components` và áp lại các thay đổi trong bảng dưới nếu bị mất.

## Thay đổi đang có hiệu lực

| Ngày       | File                                                                          | Thay đổi                                                                                                            | Lý do                                                                                                            |
| ---------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| 2026-12-02 | `src/components/application/app-navigation/base-components/mobile-header.tsx` | Thêm prop tuỳ chọn `logo?: ReactNode` (mặc định vẫn là `<UntitledLogo />`), render `{logo}` thay cho logo cố định.  | Header mobile cần hiện logo BlueMoon; component gốc gán cứng logo UntitledUI và không có cách thay từ bên ngoài. |
| 2026-12-02 | `src/features/resident-management/views/household-members.tsx`                | Ghép `AvatarLabelGroup`, `BadgeWithDot`, `Badge` và `Button` cho danh sách hộ.                                      | Hiển thị vai trò, trạng thái và mở modal Thêm nhân khẩu với hộ đã chọn.                                          |
| 2026-12-02 | `src/components/ui/modals/app-modal.tsx`                                      | Thêm tùy chọn `scrollBody` cho wrapper modal UntitledUI.                                                            | Chỉ cuộn nội dung, giữ tiêu đề và nút thao tác khi form dài.                                                     |
| 2026-12-02 | `src/components/ui/metric-grid.tsx`                                           | Ghép `TableCard.Root` và `FeaturedIcon` theo mẫu thẻ số liệu.                                                       | Làm nổi bật số tiền và số hộ trên Thu phí và Thống kê.                                                           |
| 2026-12-02 | `src/components/untitledui/application/pagination/pagination.tsx`             | Dùng bố cục `PaginationCardAdvanced` từ MCP và CLI, Việt hóa nhãn và vô hiệu hóa các điều khiển khi chưa nối logic. | Tạo footer phân trang dùng chung cho bảng danh sách.                                                             |

## Date Range Picker

| Ngày       | File                                                                                                                           | Thay đổi                                                                                                                                           | Lý do                                                                                     |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 2026-12-02 | `src/components/untitledui/application/date-picker/date-range-picker.tsx`, `range-calendar.tsx`, `cell.tsx` trong cùng thư mục | Cài từ catalog UntitledUI qua MCP và CLI. Sửa alias import, Việt hóa nhãn, đưa popover lên trên modal và giảm kích thước ô ngày trên màn hình hẹp. | Dùng lịch trong modal tạm trú / tạm vắng với giao diện tiếng Việt trên desktop và mobile. |
| 2026-12-02 | `src/features/resident-management/views/residence-date-range-field.tsx`                                                        | Ghép Date Range Picker với nhãn và lỗi theo trường, chỉ áp dụng khoảng ngày khi bấm Chọn.                                                          | Giữ định dạng ngày trong dữ liệu mock và cho phép hủy lựa chọn đang mở.                   |
