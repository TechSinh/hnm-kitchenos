-- Hoàn tác 20261216010000: MẤT dữ liệu nhóm món và số suất đã nhập. Chỉ chạy khi chắc chắn.
alter table public.hnm_daily_menus
  drop constraint if exists hnm_daily_menus_servings_range,
  drop column if exists course_group,
  drop column if exists servings;
