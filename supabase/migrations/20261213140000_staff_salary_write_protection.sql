-- Bảo vệ cột lương của bảng staff và thu hẹp quyền ghi hnm_payroll (hội đồng 11/12, Giai đoạn 2).
--
-- Hiện trạng đọc từ production (2026-12-13, chỉ đọc):
--   * `staff` có 5 cột liên quan lương: base_salary, net_income, agree_income, allowances, ot_total_amount.
--   * Policy `rbac_staff_write` cho ADMIN/MANAGER/CHUTICH/FINANCE/KETOAN/ACCOUNTANT ghi tự do; các policy
--     `hnm_import_admin_*` (chỉ ADMIN) là policy cho phép nên bị policy rộng hơn OR vào: "ADMIN-only" không được thực thi.
--   * `hnm_payroll` cho MANAGER ghi (policy `rbac_payroll_finance_admin`).
--   * Cả `staff` và `hnm_payroll` đang 0 dòng nên đổi lúc này không ảnh hưởng dữ liệu.
--
-- Việc làm:
--   1. Thêm role HR_MANAGER (trưởng phòng nhân sự) vào ràng buộc `user_roles_role_check`.
--   2. Trigger ghi trên `staff`: người không thuộc ADMIN/QUẢN TRỊ VIÊN/FINANCE/KETOAN/ACCOUNTANT không đổi được 5 cột lương.
--      Cột lương của họ bị giữ nguyên (UPDATE) hoặc đặt về 0 (INSERT) và có NOTICE; các cột khác vẫn ghi bình thường,
--      nên import hồ sơ của HR_MANAGER không bị vỡ nhưng không chạm được lương.
--      Gọi không có auth.uid() (service_role, SQL Editor) được bỏ qua để bảo trì.
--   3. Cho HR_MANAGER ghi hồ sơ nhân sự (`staff`, `hnm_staff_profiles`) qua policy riêng.
--   4. `hnm_payroll`: đọc giữ nguyên danh sách cũ; GHI chỉ ADMIN/QUẢN TRỊ VIÊN/FINANCE/KETOAN/ACCOUNTANT/CHUTICH
--      (bỏ MANAGER).
--
-- CHƯA làm (cần quyết định riêng, xem LEDGER T-0029): chặn ĐỌC cột lương cho người khác. `staff` đang cho mọi
-- user đăng nhập SELECT, và `src/lib/staffDirectory.ts` đọc `select('*')` rồi dùng base_salary/net_income để đồng bộ hồ sơ.
--
-- Hoàn tác: drop trigger trg_staff_protect_salary_cols; drop function fn_staff_protect_salary_cols();
--           drop policy hnm_hr_manager_write_* ; khôi phục policy rbac_payroll_finance_admin từ migration trước
--           (20261109003000/20261109050000) và ràng buộc user_roles_role_check không có HR_MANAGER.

-- 1. Role HR_MANAGER
alter table public.user_roles drop constraint if exists user_roles_role_check;
-- So sánh theo upper(btrim()) giống `get_user_role`, nên không phân biệt hoa thường.
alter table public.user_roles add constraint user_roles_role_check check (upper(btrim(role)) = any (array[
  'ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT','WAREHOUSE','KHO','CHEF','BEP',
  'CASHIER','THUNGAN','QA','COURIER','STAFF','VIEWER','HR_MANAGER'
]::text[]));

-- 2. Trigger bảo vệ cột lương
create or replace function public.fn_staff_protect_salary_cols()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_changed boolean;
begin
  -- service_role / SQL Editor không có auth.uid(): bảo trì, không chặn.
  if auth.uid() is null then
    return new;
  end if;
  if public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','FINANCE','KETOAN','ACCOUNTANT']) then
    return new;
  end if;

  if tg_op = 'INSERT' then
    v_changed := coalesce(new.base_salary, 0) <> 0 or coalesce(new.net_income, 0) <> 0
              or coalesce(new.agree_income, 0) <> 0 or coalesce(new.allowances, 0) <> 0
              or coalesce(new.ot_total_amount, 0) <> 0;
    new.base_salary := 0; new.net_income := 0; new.agree_income := 0; new.allowances := 0; new.ot_total_amount := 0;
  else
    v_changed := new.base_salary is distinct from old.base_salary
              or new.net_income is distinct from old.net_income
              or new.agree_income is distinct from old.agree_income
              or new.allowances is distinct from old.allowances
              or new.ot_total_amount is distinct from old.ot_total_amount;
    new.base_salary := old.base_salary; new.net_income := old.net_income; new.agree_income := old.agree_income;
    new.allowances := old.allowances; new.ot_total_amount := old.ot_total_amount;
  end if;

  if v_changed then
    raise notice 'staff: cột lương chỉ ADMIN/FINANCE/KETOAN được sửa; giá trị lương gửi lên đã bị bỏ qua';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_staff_protect_salary_cols on public.staff;
create trigger trg_staff_protect_salary_cols
  before insert or update on public.staff
  for each row execute function public.fn_staff_protect_salary_cols();

-- 3. HR_MANAGER ghi hồ sơ nhân sự (cột lương vẫn bị trigger giữ nguyên)
drop policy if exists hnm_hr_manager_write_staff on public.staff;
create policy hnm_hr_manager_write_staff on public.staff
  for all to authenticated
  using (public.has_any_role(array['HR_MANAGER']))
  with check (public.has_any_role(array['HR_MANAGER']));

drop policy if exists hnm_hr_manager_write_staff_profiles on public.hnm_staff_profiles;
create policy hnm_hr_manager_write_staff_profiles on public.hnm_staff_profiles
  for all to authenticated
  using (public.has_any_role(array['HR_MANAGER']))
  with check (public.has_any_role(array['HR_MANAGER']));

-- 4. hnm_payroll: đọc giữ nguyên, ghi bỏ MANAGER
drop policy if exists rbac_payroll_finance_admin on public.hnm_payroll;
drop policy if exists hnm_payroll_read on public.hnm_payroll;
drop policy if exists hnm_payroll_write on public.hnm_payroll;
create policy hnm_payroll_read on public.hnm_payroll
  for select to authenticated
  using (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT']));
create policy hnm_payroll_write on public.hnm_payroll
  for all to authenticated
  using (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','CHUTICH','FINANCE','KETOAN','ACCOUNTANT']))
  with check (public.has_any_role(array['ADMIN','QUẢN TRỊ VIÊN','CHUTICH','FINANCE','KETOAN','ACCOUNTANT']));

notify pgrst, 'reload schema';
