do $$
begin
  if (select count(*) from public.stock_exports) <> 1
    or (select count(*) from public.therapeutic_bom_exports) <> 1
    or (select count(*) from public.fefo_export_allocations) <> 1
    or (select stock_quantity from public.ingredients where ingredient_id='10000000-0000-0000-0000-000000000001') <> 2
    or (select qty from public.inventory_batches where id='40000000-0000-0000-0000-000000000001') <> 2
    or (select status from public.hnm_therapeutic_orders where id='50000000-0000-0000-0000-000000000001') <> 'Processing'
    or (select status from public.hnm_therapeutic_orders where id='50000000-0000-0000-0000-000000000002') <> 'Pending' then
    raise exception 'Concurrent clinical FEFO test state mismatch';
  end if;
end;
$$;
select 'Concurrent clinical FEFO: one success, one rejected, stock and order state correct' as result;
