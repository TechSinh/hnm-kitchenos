-- HOÀN TÁC 20261216070000: mở lại quyền đọc cho mọi tài khoản đăng nhập (LỘ lương, nhân sự, công nợ/giá mua lại). Chạy tay, kiểm trước.
begin;

create policy rbac_hnm_supplier_payments_read on public.hnm_supplier_payments for select to authenticated using (true);
create policy "Allow authenticated read" on public.supplier_payments for select to authenticated using (true);
create policy "Allow authenticated insert" on public.supplier_payments for insert to authenticated with check (true);
create policy "Enable read access for authenticated users" on public.supplier_debts for select to authenticated using (true);
create policy "Allow read for authenticated" on public.supplier_debt_payments for select to authenticated using (true);
create policy "Enable read access for auth" on public.supplier_debt_payments for select to authenticated using (true);
create policy rbac_salary_scales_read on public.hnm_salary_scales for select to authenticated using (true);
drop policy if exists rbac_supplier_debts_read on public.supplier_debts;
drop policy if exists rbac_supplier_debt_payments_read on public.supplier_debt_payments;
drop policy if exists rbac_hnm_supplier_contracts_read on public.hnm_supplier_contracts;
create policy p_read_supplier_contracts on public.hnm_supplier_contracts for select to authenticated using ((select auth.role()) = 'authenticated');
create policy rbac_hnm_supplier_price_pos_read on public.hnm_supplier_price_positions for select to authenticated using (true);

grant select on public.staff to authenticated;
grant select on public.hnm_staff_profiles to authenticated;

commit;
