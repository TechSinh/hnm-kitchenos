-- HOÀN TÁC cho NHAP_them_cot_ghi_chu_hnm_meal_samples.sql. Chạy lại nhiều lần được.
-- CẢNH BÁO: xóa cột sẽ mất dữ liệu ghi_chu đã nhập. Kiểm trước:
--   select count(*) from public.hnm_meal_samples where ghi_chu is not null;
alter table public.hnm_meal_samples
  drop column if exists ghi_chu;
