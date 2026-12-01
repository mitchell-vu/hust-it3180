# Nhật ký thay đổi trên component UntitledUI

Các file trong `src/components/`, `src/hooks/`, `src/providers/`, `src/utils/`, `src/styles/` được cài bằng CLI của UntitledUI
(`npx untitledui@latest add <tên>`). Quy ước của nhóm:

1. **Không sửa trực tiếp** các file này. Cần khác đi thì ghép (compose) từ các mảnh của thư viện trong `src/app/`, `src/shared/ui/` hoặc `src/features/*/views/`.
2. Nếu **bắt buộc phải sửa**, ghi lại vào file này: file nào, sửa gì, vì sao, và đánh dấu `[BlueMoon]` trong comment ở chỗ sửa.
3. ⚠️ CLI **ghi đè** file khi cài component khác có dùng chung file đó. Sau mỗi lần `untitledui add`, chạy `git diff src/components` và áp lại các thay đổi trong bảng dưới nếu bị mất.

## Thay đổi đang có hiệu lực

| Ngày       | File                                                                          | Thay đổi                                                                                                           | Lý do                                                                                                            |
| ---------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| 2026-12-02 | `src/components/application/app-navigation/base-components/mobile-header.tsx` | Thêm prop tuỳ chọn `logo?: ReactNode` (mặc định vẫn là `<UntitledLogo />`), render `{logo}` thay cho logo cố định. | Header mobile cần hiện logo BlueMoon; component gốc gán cứng logo UntitledUI và không có cách thay từ bên ngoài. |
