do $$
declare
  result uuid;
  retry uuid;
  failure text;
  requests jsonb := '[{"ingredient_id":"10000000-0000-0000-0000-000000000001","quantity":2},{"ingredient_id":"10000000-0000-0000-0000-000000000001","quantity":3}]';
begin
  result := public.fn_process_export_fefo_v2('20000000-0000-0000-0000-000000000001', 'PX-TEST-1', current_date, 'INTERNAL_B1', null, requests, array['B1','Hầm B1']);
  retry := public.fn_process_export_fefo_v2('20000000-0000-0000-0000-000000000001', 'PX-TEST-1', current_date, 'INTERNAL_B1', null, requests, array['Hầm B1','B1']);
  if result <> retry
    or (select count(*) from public.stock_exports) <> 1
    or (select total_value from public.stock_exports where id = result) <> 70
    or (select stock_quantity from public.ingredients where ingredient_id = '10000000-0000-0000-0000-000000000001') <> 11
    or (select qty from public.inventory_batches where id = '30000000-0000-0000-0000-000000000001') <> 5
    or (select qty from public.inventory_batches where id = '30000000-0000-0000-0000-000000000002') <> 0
    or (select qty from public.inventory_batches where id = '30000000-0000-0000-0000-000000000003') <> 5
    or (select qty from public.inventory_batches where id = '30000000-0000-0000-0000-000000000006') <> 1
    or (select count(*) from public.fefo_export_allocations where export_id = result) <> 2 then
    raise exception 'FEFO, ledger, totals or idempotency mismatch';
  end if;
  failure := null;
  begin
    perform public.fn_process_export_fefo_v2('20000000-0000-0000-0000-000000000002', 'PX-TEST-2', current_date, 'INTERNAL_B1', null,
      '[{"ingredient_id":"10000000-0000-0000-0000-000000000001","quantity":1},{"ingredient_id":"10000000-0000-0000-0000-000000000002","quantity":2}]', array['B1','Hầm B1']);
  exception when others then failure := sqlerrm; end;
  if failure is null or (select count(*) from public.stock_exports) <> 1
    or (select qty from public.inventory_batches where id = '30000000-0000-0000-0000-000000000003') <> 5
    or (select stock_quantity from public.ingredients where ingredient_id = '10000000-0000-0000-0000-000000000001') <> 11 then
    raise exception 'Insufficient inventory did not roll back';
  end if;
  failure := null;
  begin
    perform public.fn_process_export_fefo_v2('20000000-0000-0000-0000-000000000001', 'PX-TEST-1', current_date, 'INTERNAL_B1', null,
      '[{"ingredient_id":"10000000-0000-0000-0000-000000000001","quantity":1}]', array['B1','Hầm B1']);
  exception when others then failure := sqlerrm; end;
  if failure is null then raise exception 'Changed idempotency payload accepted'; end if;
  failure := null;
  begin
    perform public.fn_process_export_fefo_v2('20000000-0000-0000-0000-000000000001', 'PX-TEST-1', current_date, 'INTERNAL_B1', null, requests, array['B1']);
  exception when others then failure := sqlerrm; end;
  if failure is null then raise exception 'Changed idempotency warehouses accepted'; end if;
  failure := null;
  begin
    perform public.fn_process_export_fefo_v2('20000000-0000-0000-0000-000000000006', 'PX-TEST-6', current_date, 'INTERNAL_B1', null,
      '[{"ingredient_id":"10000000-0000-0000-0000-000000000001","quantity":6}]', array['B1','Hầm B1']);
  exception when others then failure := sqlerrm; end;
  if failure is null or (select count(*) from public.stock_exports) <> 1
    or (select qty from public.inventory_batches where id = '30000000-0000-0000-0000-000000000006') <> 1 then
    raise exception 'Out-of-scope warehouse was used or failure did not roll back';
  end if;
  failure := null;
  begin
    perform public.fn_process_export_fefo_v2('20000000-0000-0000-0000-000000000007', 'PX-TEST-7', current_date, 'INTERNAL_B1', null, requests, array[]::text[]);
  exception when others then failure := sqlerrm; end;
  if failure is null then raise exception 'Empty warehouse list accepted'; end if;
  failure := null;
  begin
    perform public.fn_process_export_fefo_v2('20000000-0000-0000-0000-000000000004', 'PX-TEST-4', current_date, 'INTERNAL_B1', null, '[]', array['B1']);
  exception when others then failure := sqlerrm; end;
  if failure is null then raise exception 'Empty export accepted'; end if;
  failure := null;
  begin
    perform public.fn_process_export_fefo_v2('20000000-0000-0000-0000-000000000005', 'PX-TEST-5', current_date, 'INTERNAL_B1', null,
      '[{"ingredient_id":"10000000-0000-0000-0000-000000000001","quantity":0.0001}]', array['B1']);
  exception when others then failure := sqlerrm; end;
  if failure is null then raise exception 'Unsupported precision accepted'; end if;
  perform set_config('test.actor_role', 'VIEWER', true);
  failure := null;
  begin
    perform public.fn_process_export_fefo_v2('20000000-0000-0000-0000-000000000003', 'PX-TEST-3', current_date, 'INTERNAL_B1', null, requests, array['B1']);
  exception when others then failure := sqlerrm; end;
  if failure is null then raise exception 'Unauthorized export accepted'; end if;
end;
$$;
select set_config('test.actor_role', 'CHEF', true);
set local role authenticated;
do $$
begin
  perform public.fn_process_export_fefo_v2('20000000-0000-0000-0000-000000000001', 'PX-TEST-1', current_date, 'INTERNAL_B1', null,
    '[{"ingredient_id":"10000000-0000-0000-0000-000000000001","quantity":5}]', array['B1','Hầm B1']);
  begin
    update public.fefo_export_allocations set quantity = 999;
    raise exception 'Direct allocation write was unexpectedly permitted';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.fn_process_export_fefo_internal('20000000-0000-0000-0000-000000000008', 'PX-TEST-8', current_date,
      'INTERNAL_B1', null, '[{"ingredient_id":"10000000-0000-0000-0000-000000000001","quantity":1}]', array['T1']);
    raise exception 'Direct internal FEFO call was unexpectedly permitted';
  exception when insufficient_privilege then null;
  end;
  perform set_config('test.actor_role', 'QA', true);
  begin
    perform public.fn_process_export_fefo_v2('20000000-0000-0000-0000-000000000009', 'PX-TEST-9', current_date,
      'INTERNAL_B1', null, '[{"ingredient_id":"10000000-0000-0000-0000-000000000001","quantity":1}]', array['B1']);
    raise exception 'QA manual FEFO was unexpectedly permitted';
  exception when others then
    if sqlerrm not like '%Không có quyền xuất kho FEFO%' then raise; end if;
  end;
end;
$$;
reset role;
rollback;
select 'Synthetic FEFO staging transaction passed and rolled back' as result;
