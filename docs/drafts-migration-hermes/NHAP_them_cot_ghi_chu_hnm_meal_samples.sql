-- NHÁP (chưa có timestamp; CLI gán khi anh Sinh duyệt). KHÔNG áp trực tiếp.
-- Việc: thêm cột ghi_chu (text, cho phép trống) vào public.hnm_meal_samples (hồ sơ ATTP).
-- Chạy lại nhiều lần được. Không đụng policy/trigger/RLS hiện có.
-- Giả định về production (đã đọc 2026-12-14, chỉ đọc):
--   * bảng public.hnm_meal_samples tồn tại, RLS bật, 3 policy, 1 trigger, 0 dòng
--   * chưa có cột ghi_chu (đã có chef_notes, cskh_notes, accounting_notes)
-- Hoàn tác: NHAP_them_cot_ghi_chu_hnm_meal_samples_hoan_tac.sql

alter table public.hnm_meal_samples
  add column if not exists ghi_chu text;

comment on column public.hnm_meal_samples.ghi_chu is
  'Ghi chú chung của hồ sơ mẫu lưu (ATTP). Cho phép trống.';
