-- Không bật RLS thay đổi chính sách bảng tiền nhiệm khi chưa được kiểm tra.
do $$
declare table_name text; rls_enabled boolean;
begin
  foreach table_name in array array['hnm_staff_profiles','hnm_attendance','hnm_salary_scales'] loop
    if to_regclass(format('public.%I', table_name)) is null then
      raise notice 'Thiếu bảng %, chưa cấp quyền dữ liệu lương', table_name;
      continue;
    end if;
    select relrowsecurity into rls_enabled from pg_class where oid=to_regclass(format('public.%I',table_name));
    if not rls_enabled then
      raise notice 'Bảng % chưa bật RLS; cần rà soát trước khi cấp quyền dữ liệu lương', table_name;
      continue;
    end if;
    execute format('grant select on public.%I to authenticated', table_name);
    execute format('drop policy if exists finance_payroll_source_read on public.%I', table_name);
    execute format('create policy finance_payroll_source_read on public.%I for select to authenticated using (auth.uid() is not null and public.get_user_role(auth.uid()) = ''FINANCE'')', table_name);
    if table_name = 'hnm_salary_scales' then
      execute format('grant insert, update on public.%I to authenticated', table_name);
      execute format('drop policy if exists finance_payroll_scale_insert on public.%I', table_name);
      execute format('drop policy if exists finance_payroll_scale_update on public.%I', table_name);
      execute format('create policy finance_payroll_scale_insert on public.%I for insert to authenticated with check (auth.uid() is not null and public.get_user_role(auth.uid()) = ''FINANCE'')', table_name);
      execute format('create policy finance_payroll_scale_update on public.%I for update to authenticated using (auth.uid() is not null and public.get_user_role(auth.uid()) = ''FINANCE'') with check (auth.uid() is not null and public.get_user_role(auth.uid()) = ''FINANCE'')', table_name);
    end if;
  end loop;
end $$;
notify pgrst, 'reload schema';
