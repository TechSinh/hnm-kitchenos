-- Read-only catalog inspection. Run on a confirmed target before planning BOM/FEFO migrations.
-- Returns schema metadata only; does not read business rows or change database objects.

select expected.table_name, expected.column_name,
       actual.data_type, actual.udt_name, actual.is_nullable,
       actual.numeric_precision, actual.numeric_scale,
       case when actual.column_name is null then 'MISSING' else 'PRESENT' end as column_status
from (values
  ('dishes', 'id'), ('dishes', 'dish_id'), ('dishes', 'name'), ('dishes', 'dish_name'), ('dishes', 'status'),
  ('ingredients', 'ingredient_id'), ('ingredients', 'unit'), ('ingredients', 'stock_quantity'),
  ('inventory_batches', 'id'), ('inventory_batches', 'ingredient_id'), ('inventory_batches', 'qty'),
  ('inventory_batches', 'expiry_date'), ('inventory_batches', 'unit_cost'), ('inventory_batches', 'received_at'),
  ('stock_exports', 'id'), ('stock_exports', 'export_id'), ('stock_exports', 'export_code'),
  ('stock_exports', 'items'), ('stock_exports', 'total_value'), ('stock_exports', 'total_amount'),
  ('production_batches', 'batch_id'), ('production_batches', 'dish_name'), ('production_batches', 'target_qty'),
  ('production_batches', 'status'), ('production_batches', 'updated_at'),
  ('production_batches', 'therapeutic_recipe_id')
) as expected(table_name, column_name)
left join information_schema.columns actual
  on actual.table_schema = 'public'
 and actual.table_name = expected.table_name
 and actual.column_name = expected.column_name
order by expected.table_name, expected.column_name;

select c.relname as table_name, con.conname as constraint_name, con.contype as constraint_type,
       pg_catalog.pg_get_constraintdef(con.oid, true) as definition
from pg_catalog.pg_constraint con
join pg_catalog.pg_class c on c.oid = con.conrelid
join pg_catalog.pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('dishes', 'ingredients', 'inventory_batches', 'stock_exports',
                    'production_batches', 'dish_bom_versions', 'dish_bom_items')
order by c.relname, con.conname;

select tablename, indexname, indexdef
from pg_catalog.pg_indexes
where schemaname = 'public'
  and tablename in ('dishes', 'ingredients', 'inventory_batches', 'stock_exports',
                    'production_batches', 'dish_bom_versions', 'dish_bom_items')
order by tablename, indexname;

select c.relname as table_name, c.relrowsecurity as rls_enabled,
       c.relforcerowsecurity as rls_forced, p.polname as policy_name,
       p.polcmd as command, p.polpermissive as permissive,
       array(select case when role_oid = 0 then 'PUBLIC' else pg_catalog.pg_get_userbyid(role_oid) end
             from unnest(p.polroles) as role_oid) as policy_roles,
       pg_catalog.pg_get_expr(p.polqual, p.polrelid) as using_expression,
       pg_catalog.pg_get_expr(p.polwithcheck, p.polrelid) as check_expression
from pg_catalog.pg_class c
join pg_catalog.pg_namespace n on n.oid = c.relnamespace
left join pg_catalog.pg_policy p on p.polrelid = c.oid
where n.nspname = 'public' and c.relkind in ('r', 'p')
  and c.relname in ('dishes', 'ingredients', 'inventory_batches', 'stock_exports',
                    'production_batches', 'dish_bom_versions', 'dish_bom_items')
order by c.relname, p.polname;

select c.relname as table_name,
       case when pg_catalog.to_regrole('authenticated') is not null
         then pg_catalog.has_table_privilege('authenticated', c.oid, 'SELECT') end as authenticated_select,
       case when pg_catalog.to_regrole('authenticated') is not null
         then pg_catalog.has_table_privilege('authenticated', c.oid, 'INSERT') end as authenticated_insert,
       case when pg_catalog.to_regrole('authenticated') is not null
         then pg_catalog.has_table_privilege('authenticated', c.oid, 'UPDATE') end as authenticated_update,
       case when pg_catalog.to_regrole('authenticated') is not null
         then pg_catalog.has_table_privilege('authenticated', c.oid, 'DELETE') end as authenticated_delete
from pg_catalog.pg_class c
join pg_catalog.pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'p')
  and c.relname in ('dishes', 'ingredients', 'inventory_batches', 'stock_exports',
                    'production_batches', 'dish_bom_versions', 'dish_bom_items')
order by c.relname;

select c.relname as table_name, t.tgname as trigger_name, t.tgenabled as enabled,
       pg_catalog.pg_get_triggerdef(t.oid, true) as definition
from pg_catalog.pg_trigger t
join pg_catalog.pg_class c on c.oid = t.tgrelid
join pg_catalog.pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and not t.tgisinternal
  and c.relname in ('ingredients', 'inventory_batches', 'stock_exports', 'production_batches',
                    'dish_bom_versions', 'dish_bom_items')
order by c.relname, t.tgname;

select p.proname as function_name, pg_catalog.pg_get_function_identity_arguments(p.oid) as arguments,
       p.prosecdef as security_definer
from pg_catalog.pg_proc p
join pg_catalog.pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('get_user_role', 'fn_create_dish_bom', 'fn_approve_dish_bom',
                    'fn_start_production', 'fn_process_export', 'fn_update_therapeutic_order_status')
order by p.proname, arguments;
