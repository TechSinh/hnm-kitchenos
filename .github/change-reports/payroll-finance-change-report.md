# Báo cáo thay đổi Lương sang Tài chính

## Kết quả
- Thay chi phí nhân công cố định trong `fn_close_daily_pl` bằng tổng lương bảng lương theo tháng.
- Chi phí lương ngày được phân bổ theo số ngày thực tế của tháng.
- Bổ sung `labor_cost` và `opex` vào `fn_financial_summary`.
- P&L trừ giá vốn, chi phí sản xuất và chi phí lương.
- Trang Tài chính nhận trực tiếp dữ liệu chi phí vận hành từ RPC.

## Điểm liên thông
- Chấm công -> Bảng lương -> Chi phí nhân công -> Báo cáo P&L.

## Nghiệm thu
- Migration: `supabase/migrations/20261109003000_payroll_financial_integration.sql`.
- Frontend build production thành công.
- Trang `/attendance` đã mở để kiểm tra luồng chấm công.
