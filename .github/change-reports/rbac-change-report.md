# Báo cáo thay đổi RBAC

## Phạm vi
- Chuẩn hóa vai trò production: `ADMIN`, `CHEF`, `CASHIER`, `WAREHOUSE`, `QA`, `VIEWER`.
- Loại bỏ policy ghi ERP chung cho mọi tài khoản đã xác thực.
- Thêm policy ghi theo vai trò cho kho, bếp, POS và quản trị.
- Bảo vệ các route tài chính, kho, nhập/xuất, điều hành nấu và dinh dưỡng.
- Điều chỉnh sidebar theo vai trò đăng nhập.

## Xác minh
- Migration production áp dụng thành công.
- Không còn policy `authenticated_write` cho bảng ERP.
- Frontend production build thành công.
