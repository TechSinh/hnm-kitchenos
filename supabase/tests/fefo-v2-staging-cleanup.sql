-- Clean up only the synthetic FEFO concurrency fixture after checking its exact contents.
begin;
do $$
begin
  if (select count(*) from public.ingredients) <> 3
    or (select count(*) from public.inventory_batches) <> 6
    or (select count(*) from public.stock_exports) <> 2
    or (select count(*) from public.fefo_export_requests) <> 2
    or (select count(*) from public.fefo_export_allocations) <> 3
    or exists (select 1 from public.ingredients where ingredient_id not in
      ('10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000003'))
    or exists (select 1 from public.stock_exports where export_code not in ('PX-CONC-1', 'PX-CONC-3'))
    or exists (select 1 from public.fefo_export_requests where idempotency_key not in
      ('20000000-0000-0000-0000-000000000011', '20000000-0000-0000-0000-000000000013'))
    or exists (select 1 from public.inventory_batches where id not in
      ('30000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000002',
       '30000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000004',
       '30000000-0000-0000-0000-000000000005', '30000000-0000-0000-0000-000000000006')) then
    raise exception 'Fixture changed unexpectedly; manual inspection required before cleanup';
  end if;
end;
$$;
drop function public.fn_process_export_fefo_v2(uuid, text, date, text, text, jsonb, text[]);
drop function public.fn_process_export_fefo_internal(uuid, text, date, text, text, jsonb, text[]);
drop table public.fefo_export_allocations;
drop table public.fefo_export_requests;
drop table public.stock_exports;
drop table public.inventory_batches;
drop table public.ingredients;
drop function public.get_user_role(uuid);
delete from auth.users where id = '00000000-0000-0000-0000-000000000001';
commit;
select 'Synthetic FEFO concurrency fixture removed' as result;
