# Báo cáo thay đổi Lịch trực

## Kết quả
- Chuẩn hóa dữ liệu ca trực theo `hnm_staff_profiles.id`.
- Đồng bộ ca trực legacy có `user_id` sang `staff_id` khi trùng mã nhân sự.
- Loại bản ghi trùng cùng nhân viên, ngày và ca.
- Thêm chỉ mục duy nhất theo nhân viên, ngày và loại ca.
- Chuẩn hóa các mã ca `SANG`, `CHIEU`, `TOI`, `TRUA`.
- Sửa thao tác xóa ca theo khóa chính `shift_id`.

## Điểm liên thông
- Nhân sự -> Lịch trực -> Chấm công -> Tính lương -> Báo cáo tài chính.

## Nghiệm thu
- Migration: `supabase/migrations/20261109001000_normalize_shifts.sql`.
- Frontend: `hnm-kitchenos/src/features/schedule/ScheduleManager.jsx`.
