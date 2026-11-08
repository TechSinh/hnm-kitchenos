insert into public.dishes values ('30000000-0000-0000-0000-000000000001', 'Chao', 'Chao', 'ACTIVE');
insert into public.hnm_therapeutic_orders(id,order_date,meal_session,diet_code,status)
select md5('clinical-order-' || n)::uuid, current_date, 'Trua', 'Chao', 'Pending'
from generate_series(1,50) n;
do $$
declare
  batch uuid;
  ids uuid[];
  result uuid[];
begin
  select min(production_batch_id::text)::uuid, array_agg(id order by id)
    into batch, ids from public.hnm_therapeutic_orders;
  if batch is null or (select count(distinct production_batch_id) from public.hnm_therapeutic_orders) <> 1
    or not exists (select 1 from public.production_batches where batch_id = batch and target_qty = 50 and quantity = 50) then
    raise exception 'Clinical batch grouping or quantity mismatch';
  end if;
  result := public.fn_update_therapeutic_order_status(batch, ids, 'PREPARING', '20000000-0000-0000-0000-000000000001');
  if cardinality(result) <> 50
    or (select status from public.production_batches where batch_id = batch) <> 'PREPARING' then
    raise exception 'Clinical status transition mismatch';
  end if;
  if public.fn_update_therapeutic_order_status(batch, ids, 'PREPARING', '20000000-0000-0000-0000-000000000001') <> result then
    raise exception 'Clinical retry mismatch';
  end if;
end;
$$;
insert into public.hnm_therapeutic_orders(id,order_date,meal_session,diet_code,status)
values ('10000000-0000-0000-0000-000000000001', current_date + 1, 'Trua', 'Chao', 'Pending');
do $$
declare batch uuid;
begin
  select production_batch_id into batch from public.hnm_therapeutic_orders
    where id = '10000000-0000-0000-0000-000000000001';
  delete from public.hnm_therapeutic_orders where id = '10000000-0000-0000-0000-000000000001';
  if (select status from public.production_batches where batch_id = batch) <> 'CANCELLED' then
    raise exception 'Clinical empty batch cancellation failed';
  end if;
end;
$$;
rollback;
select 'Synthetic clinical schema staging transaction passed and rolled back' as result;
