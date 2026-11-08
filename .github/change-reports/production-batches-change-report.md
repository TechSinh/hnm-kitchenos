# Báo cáo thay đổi Lệnh nấu B1

## Kết quả
- Bảng `production_batches` đã hoạt động với trạng thái PENDING, PREPARING, PACKAGED, DELIVERED.
- RPC `fn_start_production` trừ nguyên liệu theo FEFO khi chuyển sang PREPARING.
- Điều hành nấu đã liên thông với ca sản xuất, BOM định lượng và tài chính.
- Bàn giao suất ăn có khóa QA/CCP và Kiểm thực 3 bước.

## Nghiệm thu
- Màn hình: `/b1-routing`.
- Frontend build production thành công.
- Bước tiếp theo: rà RLS toàn bộ bảng ERP.
