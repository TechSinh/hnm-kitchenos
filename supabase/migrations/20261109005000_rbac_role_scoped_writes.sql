drop policy if exists "authenticated_write" on public.accounting_locks;
drop policy if exists "authenticated_write" on public.accounting_periods;
drop policy if exists "authenticated_write" on public.branches;
drop policy if exists "authenticated_write" on public.daily_operating_costs;
drop policy if exists "authenticated_write" on public.document_lines;
drop policy if exists "authenticated_write" on public.document_sequences;
drop policy if exists "authenticated_write" on public.documents;
drop policy if exists "authenticated_write" on public.outbox_events;
drop policy if exists "authenticated_write" on public.users;

alter table public.user_roles drop constraint if exists user_roles_role_check;
alter table public.user_roles
  add constraint user_roles_role_check
  check (role in ('ADMIN', 'CHEF', 'CASHIER', 'WAREHOUSE', 'QA', 'VIEWER'));

do $$
declare
  policy_row record;
begin
  for policy_row in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and policyname = 'authenticated_write'
  loop
    execute format('drop policy if exists "authenticated_write" on %I.%I',
      policy_row.schemaname, policy_row.tablename);
  end loop;
end;
$$;

do $$
declare
  table_name text;
  admin_tables text[] := array[
    'accounting_locks','accounting_periods','branches','daily_operating_costs',
    'document_lines','document_sequences','documents','outbox_events','users',
    'purchase_orders','purchase_order_details','supplier_prices','supplier_price_history'
  ];
begin
  foreach table_name in array admin_tables loop
    execute format('drop policy if exists "admin_write" on public.%I', table_name);
    execute format(
      'create policy "admin_write" on public.%I for all to authenticated using (public.get_user_role(auth.uid()) = ''ADMIN'') with check (public.get_user_role(auth.uid()) = ''ADMIN'')',
      table_name
    );
  end loop;
end;
$$;

do $$
declare
  table_name text;
  warehouse_tables text[] := array[
    'branches','hnm_inventory_exports','stock_export_details','stocktake_details',
    'stocktakes','warehouse_transaction_lines','warehouse_transactions'
  ];
  kitchen_tables text[] := array[
    'clinical_orders','daily_meal_plans','daily_menus','dish_bom_details',
    'drink_recipes','meal_combos','patients','production_batches','waste_records'
  ];
  pos_tables text[] := array['hnm_pos_orders'];
begin
  foreach table_name in array warehouse_tables loop
    if to_regclass(format('public.%I', table_name)) is not null then
      execute format('drop policy if exists "warehouse_write" on public.%I', table_name);
      execute format(
        'create policy "warehouse_write" on public.%I for all to authenticated using (public.get_user_role(auth.uid()) in (''ADMIN'', ''WAREHOUSE'')) with check (public.get_user_role(auth.uid()) in (''ADMIN'', ''WAREHOUSE''))',
        table_name
      );
    end if;
  end loop;

  foreach table_name in array kitchen_tables loop
    if to_regclass(format('public.%I', table_name)) is not null then
      execute format('drop policy if exists "kitchen_write" on public.%I', table_name);
      execute format(
        'create policy "kitchen_write" on public.%I for all to authenticated using (public.get_user_role(auth.uid()) in (''ADMIN'', ''CHEF'', ''QA'')) with check (public.get_user_role(auth.uid()) in (''ADMIN'', ''CHEF'', ''QA''))',
        table_name
      );
    end if;
  end loop;

  foreach table_name in array pos_tables loop
    execute format('drop policy if exists "pos_write" on public.%I', table_name);
    execute format(
      'create policy "pos_write" on public.%I for all to authenticated using (public.get_user_role(auth.uid()) in (''ADMIN'', ''CASHIER'')) with check (public.get_user_role(auth.uid()) in (''ADMIN'', ''CASHIER''))',
      table_name
    );
  end loop;
end;
$$;

grant select on all tables in schema public to authenticated;
grant select on all sequences in schema public to authenticated;
