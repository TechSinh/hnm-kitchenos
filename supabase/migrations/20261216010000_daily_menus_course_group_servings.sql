-- Lưới thực đơn tuần (MenuManager): thêm nhóm món và số suất cho mỗi dòng hnm_daily_menus.
-- Chỉ thêm cột, không đổi policy RLS đã có; cột null = món cũ chưa phân nhóm. Chạy lại an toàn.
-- Bọc to_regclass vì DDL của hnm_daily_menus không nằm trong repo (bảng chỉ có trên production).
do $$
begin
  if to_regclass('public.hnm_daily_menus') is not null then
    alter table public.hnm_daily_menus
      add column if not exists course_group text,
      add column if not exists servings integer;
    if not exists (select 1 from pg_constraint where conname = 'hnm_daily_menus_servings_range') then
      alter table public.hnm_daily_menus
        add constraint hnm_daily_menus_servings_range check (servings is null or servings between 0 and 100000);
    end if;
  end if;
end $$;
