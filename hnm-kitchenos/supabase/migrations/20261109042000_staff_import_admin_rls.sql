do $$
declare
  table_name text;
begin
  foreach table_name in array array['staff', 'hnm_staff_profiles'] loop
    if to_regclass(format('public.%I', table_name)) is null then
      raise exception 'Import nhân sự: thiếu bảng public.%', table_name;
    end if;
    execute format('alter table public.%I enable row level security', table_name);
    execute format('drop policy if exists hnm_import_admin_select on public.%I', table_name);
    execute format('drop policy if exists hnm_import_admin_insert on public.%I', table_name);
    execute format('drop policy if exists hnm_import_admin_update on public.%I', table_name);
    execute format('create policy hnm_import_admin_select on public.%I for select to authenticated using (auth.uid() is not null and public.get_user_role(auth.uid()) = ''ADMIN'')', table_name);
    execute format('create policy hnm_import_admin_insert on public.%I for insert to authenticated with check (auth.uid() is not null and public.get_user_role(auth.uid()) = ''ADMIN'')', table_name);
    execute format('create policy hnm_import_admin_update on public.%I for update to authenticated using (auth.uid() is not null and public.get_user_role(auth.uid()) = ''ADMIN'') with check (auth.uid() is not null and public.get_user_role(auth.uid()) = ''ADMIN'')', table_name);
    execute format('grant select, insert, update on public.%I to authenticated', table_name);
  end loop;
end $$;
notify pgrst, 'reload schema';
