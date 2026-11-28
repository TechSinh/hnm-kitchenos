-- CHỈ DÙNG CHO PGLITE LOCAL: mô phỏng môi trường đã ngừng các đường ghi kho cũ.
-- Không áp dụng tệp này lên staging hoặc production.
do $$
declare
  routine record;
  column_privilege record;
begin
  for routine in
    select p.oid::regprocedure as signature
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('complete_stocktake_atomic', 'create_stock_export_atomic', 'deduct_inventory_fefo',
        'fn_create_waste_record', 'fn_deduct_batches_fefo', 'fn_insert_inventory_batch',
        'fn_process_export', 'fn_process_import', 'fn_receive_ingredient_batch', 'fn_receive_purchase_order',
        'fn_start_production', 'fn_transfer_to_wip')
      and p.prokind = 'f'
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', routine.signature);
  end loop;

  revoke insert, update, delete on public.ingredients, public.inventory_batches, public.stock_exports
    from public, anon, authenticated;
  for column_privilege in
    select distinct table_name, column_name, privilege_type
    from information_schema.column_privileges
    where table_schema = 'public'
      and table_name in ('ingredients', 'inventory_batches', 'stock_exports')
      and grantee in ('PUBLIC', 'anon', 'authenticated')
      and privilege_type in ('INSERT', 'UPDATE')
  loop
    execute format('revoke %s (%I) on public.%I from public, anon, authenticated',
      column_privilege.privilege_type, column_privilege.column_name, column_privilege.table_name);
  end loop;
end;
$$;
