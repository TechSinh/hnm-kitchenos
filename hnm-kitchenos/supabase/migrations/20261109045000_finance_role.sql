alter table public.user_roles drop constraint if exists user_roles_role_check;
alter table public.user_roles add constraint user_roles_role_check
  check (role in ('ADMIN', 'CHEF', 'CASHIER', 'WAREHOUSE', 'QA', 'VIEWER', 'FINANCE'));

create policy finance_payables_read on public.supplier_payables
  for select to authenticated using (public.get_user_role(auth.uid()) = 'FINANCE');
create policy finance_reconciliation_read on public.hnm_canteen_pos_reconciliations
  for select to authenticated using (public.get_user_role(auth.uid()) = 'FINANCE');
create policy finance_contract_read on public.confidential_supplier_contracts
  for select to authenticated using (public.get_user_role(auth.uid()) = 'FINANCE');

alter table public.hnm_payrolls enable row level security;
grant select, insert, update on public.hnm_payrolls to authenticated;
create policy finance_payroll_select on public.hnm_payrolls
  for select to authenticated using (public.get_user_role(auth.uid()) = 'FINANCE');
create policy finance_payroll_insert on public.hnm_payrolls
  for insert to authenticated with check (public.get_user_role(auth.uid()) = 'FINANCE');
create policy finance_payroll_update on public.hnm_payrolls
  for update to authenticated using (public.get_user_role(auth.uid()) = 'FINANCE')
  with check (public.get_user_role(auth.uid()) = 'FINANCE');

grant select, insert, update on public.daily_operating_costs to authenticated;
create policy finance_cost_select on public.daily_operating_costs
  for select to authenticated using (public.get_user_role(auth.uid()) = 'FINANCE');
create policy finance_cost_insert on public.daily_operating_costs
  for insert to authenticated with check (public.get_user_role(auth.uid()) = 'FINANCE');
create policy finance_cost_update on public.daily_operating_costs
  for update to authenticated using (public.get_user_role(auth.uid()) = 'FINANCE')
  with check (public.get_user_role(auth.uid()) = 'FINANCE');
notify pgrst, 'reload schema';
