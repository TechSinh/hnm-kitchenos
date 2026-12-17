-- BẢN NHÁP T-0204 (chưa phải migration, chờ anh Sinh duyệt ma trận vai rồi mới chuyển vào supabase/migrations/).
-- Siết quyền ĐỌC nhóm bảng tiền cho vai tài chính; trước đây mọi tài khoản đăng nhập đọc được (policy `true`).
-- Policy cộng dồn kiểu OR nên phải bỏ policy `true`. Bảng đều đang 0 dòng trên production (dbread 17/12).
-- Không đụng `employees`, `hnm_staffs`: không có cột lương, là danh bạ dùng chung nhiều màn.
begin;

-- 1) Hóa đơn/thanh toán bệnh viện: đọc chỉ vai tài chính; bỏ policy GHI cho mọi tài khoản đăng nhập (p_write_hospital_invoices).
drop policy if exists p_read_hospital_invoices on public.hnm_hospital_invoices;
drop policy if exists p_write_hospital_invoices on public.hnm_hospital_invoices;
drop policy if exists rbac_hospital_invoices_read on public.hnm_hospital_invoices;
drop policy if exists rbac_hospital_payments_read on public.hnm_hospital_payments;
create policy rbac_hospital_invoices_read on public.hnm_hospital_invoices for select to authenticated
  using (public.has_any_role(ARRAY['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT']));
create policy rbac_hospital_payments_read on public.hnm_hospital_payments for select to authenticated
  using (public.has_any_role(ARRAY['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT']));

-- 2) Quỹ thưởng và điểm KPI từng người.
drop policy if exists hnm_payouts_read on public.hnm_bonus_payouts;
drop policy if exists hnm_scores_read on public.hnm_kpi_employee_scores;
create policy hnm_payouts_read on public.hnm_bonus_payouts for select to authenticated
  using (public.has_any_role(ARRAY['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT']));
create policy hnm_scores_read on public.hnm_kpi_employee_scores for select to authenticated
  using (public.has_any_role(ARRAY['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','HR_MANAGER']));

-- 3) Chi phí vận hành hằng ngày: finance_* chỉ khớp đúng FINANCE, thêm vai quản lý/kế toán đọc.
drop policy if exists authenticated_read on public.daily_operating_costs;
drop policy if exists rbac_daily_operating_costs_read on public.daily_operating_costs;
create policy rbac_daily_operating_costs_read on public.daily_operating_costs for select to authenticated
  using (public.has_any_role(ARRAY['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT']));

-- 4) Hợp đồng kinh tế: kho đọc được (mặc định đã giữ ở CHO_ANH mục 3), bếp/QA/giao hàng/thu ngân thì không.
drop policy if exists "Allow authenticated read" on public.hnm_contracts;
drop policy if exists rbac_hnm_contracts_read on public.hnm_contracts;
drop policy if exists rbac_hnm_contract_addenda_read on public.hnm_contract_addenda;
create policy rbac_hnm_contracts_read on public.hnm_contracts for select to authenticated
  using (public.has_any_role(ARRAY['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT','WAREHOUSE','KHO']));
create policy rbac_hnm_contract_addenda_read on public.hnm_contract_addenda for select to authenticated
  using (public.has_any_role(ARRAY['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT','WAREHOUSE','KHO']));

commit;
