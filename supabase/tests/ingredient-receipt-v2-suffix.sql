create function public.test_fail_receipt_ledger() returns trigger language plpgsql as $$
begin
  if current_setting('test.fail_receipt', true) = 'yes' then
    raise exception 'Injected ledger failure';
  end if;
  return new;
end;
$$;
create trigger test_fail_receipt_ledger before insert on public.ingredient_receipt_requests
  for each row execute function public.test_fail_receipt_ledger();

do $$
declare
  batch uuid;
  retry uuid;
  failure text;
  received timestamptz := '2026-01-01 10:00:00+00';
begin
  batch := public.fn_receive_ingredient_batch_v2('20000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001', null, 2.5, current_date+10, 25, received);
  retry := public.fn_receive_ingredient_batch_v2('20000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001', null, 2.5, current_date+10, 25, received);
  if batch <> retry or (select count(*) from public.inventory_batches) <> 1
    or (select stock_quantity from public.ingredients where ingredient_id='10000000-0000-0000-0000-000000000001') <> 12.5
    or not exists (select 1 from public.inventory_batches where id=batch and qty=2.5 and warehouse='Hầm B1'
      and unit='kg' and unit_cost=25 and expiry_date=current_date+10) then
    raise exception 'Receipt, lot, balance or retry mismatch';
  end if;
  failure := null;
  begin
    perform public.fn_receive_ingredient_batch_v2('20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000001', null, 3, current_date+10, 25, received);
  exception when others then failure := sqlerrm; end;
  if failure is null or failure not like '%Khóa chống trùng%' then raise exception 'Changed key payload was accepted'; end if;
  failure := null;
  begin
    perform public.fn_receive_ingredient_batch_v2('20000000-0000-0000-0000-000000000002',
      '10000000-0000-0000-0000-000000000001', null, 2, current_date-1, 25, received);
  exception when others then failure := sqlerrm; end;
  if failure is null or failure not like '%hết hạn%' then raise exception 'Expired receipt was accepted'; end if;
  failure := null;
  begin
    perform public.fn_receive_ingredient_batch_v2('20000000-0000-0000-0000-000000000003',
      '10000000-0000-0000-0000-000000000001', null, 0.0001, current_date+1, 25, received);
  exception when others then failure := sqlerrm; end;
  if failure is null then raise exception 'Invalid precision was accepted'; end if;
  failure := null;
  begin
    perform public.fn_receive_ingredient_batch_v2('20000000-0000-0000-0000-000000000005',
      '10000000-0000-0000-0000-000000000001', null, 1, current_date+1, 25.001, received);
  exception when others then failure := sqlerrm; end;
  if failure is null then raise exception 'Invalid unit cost precision was accepted'; end if;
  perform set_config('test.fail_receipt','yes',true);
  failure := null;
  begin
    perform public.fn_receive_ingredient_batch_v2('20000000-0000-0000-0000-000000000006',
      '10000000-0000-0000-0000-000000000001', null, 1, current_date+1, 25, received);
  exception when others then failure := sqlerrm; end;
  if failure is distinct from 'Injected ledger failure' then raise exception 'Ledger failure was not injected'; end if;
  perform set_config('test.fail_receipt','no',true);
  perform set_config('test.actor_role','VIEWER',true);
  failure := null;
  begin
    perform public.fn_receive_ingredient_batch_v2('20000000-0000-0000-0000-000000000004',
      '10000000-0000-0000-0000-000000000001', null, 1, current_date+1, 25, received);
  exception when others then failure := sqlerrm; end;
  if failure is null or failure not like '%Không có quyền%' then raise exception 'Unauthorized receipt was accepted'; end if;
  if (select count(*) from public.inventory_batches) <> 1
    or (select count(*) from public.ingredient_receipt_requests) <> 1
    or (select stock_quantity from public.ingredients where ingredient_id='10000000-0000-0000-0000-000000000001') <> 12.5 then
    raise exception 'Failure changed inventory or receipt ledger';
  end if;
  perform set_config('test.actor_role','WAREHOUSE',true);
  insert into public.ingredients values ('10000000-0000-0000-0000-000000000002','Gạo','kg',0);
  batch := public.fn_receive_ingredient_batch_v2('20000000-0000-0000-0000-000000000007',
    '10000000-0000-0000-0000-000000000002', null, 2, current_date+10, 25, received);
  if not exists (select 1 from public.inventory_batches where id=batch and ingredient_id='10000000-0000-0000-0000-000000000002' and qty=2)
    or (select stock_quantity from public.ingredients where ingredient_id='10000000-0000-0000-0000-000000000002') <> 2 then
    raise exception 'Receipt with UUID ingredient identifier failed';
  end if;
end;
$$;
set local role authenticated;
do $$
begin
  begin
    update public.ingredient_receipt_requests set quantity=999;
    raise exception 'Direct request update was unexpectedly permitted';
  exception when insufficient_privilege then null;
  end;
end;
$$;
reset role;
rollback;
select 'Synthetic atomic receipt checks passed and rolled back' as result;
