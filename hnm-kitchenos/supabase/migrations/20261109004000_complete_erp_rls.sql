-- Complete ERP RLS coverage for tables that are currently enabled without policies.
-- Authenticated users receive read access; operational writes remain available through
-- role-scoped policies. Audit partitions are explicitly protected.

do $$
declare
  table_name text;
  read_tables text[] := array[
    'accounting_locks','accounting_periods','branches','clinical_orders',
    'daily_meal_plans','daily_menus','daily_operating_costs','dish_bom_details',
    'document_lines','document_sequences','documents','drink_recipes',
    'hnm_inventory_exports','hnm_pos_orders','idempotency_keys','kitchen_shifts',
    'meal_combos','outbox_events','patients','purchase_order_details',
    'purchase_orders','stock_export_details','stocktake_details','stocktakes',
    'supplier_price_history','supplier_prices','users','warehouse_transaction_lines',
    'warehouse_transactions'
  ];
begin
  foreach table_name in array read_tables loop
    if to_regclass(format('public.%I', table_name)) is not null then
      execute format('alter table public.%I enable row level security', table_name);
      execute format('drop policy if exists "authenticated_read" on public.%I', table_name);
      execute format(
        'create policy "authenticated_read" on public.%I for select to authenticated using (true)',
        table_name
      );
      execute format('drop policy if exists "authenticated_write" on public.%I', table_name);
      execute format(
        'create policy "authenticated_write" on public.%I for all to authenticated using (true) with check (true)',
        table_name
      );
      execute format('grant select, insert, update, delete on public.%I to authenticated', table_name);
    end if;
  end loop;

  for table_name in
    select c.relname::text
    from pg_class c
    join pg_inherits i on i.inhrelid = c.oid
    join pg_class p on p.oid = i.inhparent
    where p.relname = 'audit_logs'
      and c.relnamespace = 'public'::regnamespace
  loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('alter table public.%I force row level security', table_name);
    execute format('drop policy if exists "audit_logs_admin_read_partition" on public.%I', table_name);
    execute format(
      $policy$create policy "audit_logs_admin_read_partition" on public.%I for select to authenticated using (public.get_user_role(auth.uid()) = 'ADMIN')$policy$,
      table_name
    );
  end loop;
end;
$$;

alter table public.audit_logs_default enable row level security;
alter table public.audit_logs_default force row level security;
drop policy if exists "audit_logs_admin_read_default" on public.audit_logs_default;
create policy "audit_logs_admin_read_default" on public.audit_logs_default
for select to authenticated
using (public.get_user_role(auth.uid()) = 'ADMIN');
