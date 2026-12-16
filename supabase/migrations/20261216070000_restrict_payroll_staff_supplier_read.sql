-- Chặn lộ lương, thông tin cá nhân nhân viên và công nợ/giá mua nhà cung cấp cho mọi tài khoản đăng nhập.
-- Policy Postgres cộng dồn kiểu OR: bỏ các policy đọc `true`/chỉ-cần-đăng-nhập thì các policy theo vai còn lại mới có tác dụng.
-- Không đụng hnm_kitchen_staff_accounts (PIN giao hàng, hai màn điện thoại đọc/ghi trực tiếp): cần kế hoạch riêng.
-- Mặc định an toàn, chờ anh Sinh xác nhận: kho (WAREHOUSE/KHO) chỉ đọc hợp đồng và vị thế giá nhà cung cấp, không đọc công nợ/thanh toán.

begin;

-- 1) Công nợ, thanh toán nhà cung cấp: chỉ còn các policy theo vai sẵn có (ghi/đọc của ADMIN, MANAGER, FINANCE, KETOAN, KHO...).
drop policy if exists rbac_hnm_supplier_payments_read on public.hnm_supplier_payments;
drop policy if exists "Allow authenticated read" on public.supplier_payments;
drop policy if exists "Allow authenticated insert" on public.supplier_payments; -- cho mọi người đăng nhập ghi thanh toán; rbac_supplier_payments_write đã lo phần ghi
drop policy if exists "Enable read access for authenticated users" on public.supplier_debts;
drop policy if exists "Allow read for authenticated" on public.supplier_debt_payments;
drop policy if exists "Enable read access for auth" on public.supplier_debt_payments;

-- Policy theo vai còn lại của hai bảng này không có FINANCE/CHUTICH/ACCOUNTANT: thêm để vai tài chính không mất quyền đọc.
do $$
declare t text;
begin
  foreach t in array array['supplier_debts','supplier_debt_payments'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop policy if exists %I on public.%I', 'rbac_' || t || '_read', t);
      execute format($q$create policy %I on public.%I for select to authenticated
        using (public.has_any_role(ARRAY['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT']))$q$, 'rbac_' || t || '_read', t);
    end if;
  end loop;
end $$;

-- 2) Bảng thang lương.
drop policy if exists rbac_salary_scales_read on public.hnm_salary_scales;

-- 3) Giá mua: hợp đồng nhà cung cấp (đơn giá) và vị thế giá.
drop policy if exists p_read_supplier_contracts on public.hnm_supplier_contracts;
drop policy if exists rbac_hnm_supplier_contracts_read on public.hnm_supplier_contracts;
do $$
begin
  if to_regclass('public.hnm_supplier_contracts') is not null then
    execute $q$create policy rbac_hnm_supplier_contracts_read on public.hnm_supplier_contracts
      for select to authenticated
      using (public.has_any_role(ARRAY['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','FINANCE','KETOAN','ACCOUNTANT','WAREHOUSE','KHO']))$q$;
  end if;
end $$;
drop policy if exists rbac_hnm_supplier_price_pos_read on public.hnm_supplier_price_positions;

-- 4) Cột nhạy cảm của nhân viên: RLS không lọc theo cột nên dùng quyền theo cột.
-- staff (bảng nhập từ Excel, có tài khoản ngân hàng, lương, thuế, ngày sinh): chỉ còn các cột màn hình đang đọc.
revoke select on public.staff from authenticated;
grant select (id, staff_code, full_name, position, status) on public.staff to authenticated;

-- hnm_staff_profiles: bỏ quyền đọc cột base_salary, giữ các cột còn lại (màn phát suất ăn chỉ đọc tên, mã, phòng ban).
-- Cột thêm về sau phải được grant select riêng.
do $$
declare cols text;
begin
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position) into cols
  from information_schema.columns
  where table_schema = 'public' and table_name = 'hnm_staff_profiles' and column_name <> 'base_salary';
  execute 'revoke select on public.hnm_staff_profiles from authenticated';
  execute format('grant select (%s) on public.hnm_staff_profiles to authenticated', cols);
end $$;

commit;
