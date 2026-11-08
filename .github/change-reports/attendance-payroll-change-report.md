# Báo cáo thay đổi Chấm công và Tính lương

## Kết quả
- Liên kết `hnm_attendance.shift_id` với lịch trực.
- Bổ sung các trường chi tiết vào `hnm_payrolls`.
- Thêm khóa duy nhất bảng lương theo nhân viên và tháng.
- Frontend chuyển tính lương sang RPC `fn_calculate_monthly_payroll(text)`.

## Điểm liên thông
- Nhân sự -> Lịch trực -> Chấm công -> Bảng lương -> Báo cáo tài chính.

## Nghiệm thu
- Migration: `supabase/migrations/20261109002000_attendance_payroll_integration.sql`.
- Frontend build production thành công.
