insert into public.dishes values
  ('30000000-0000-0000-0000-000000000001','Chao','Chao','ACTIVE'),
  ('30000000-0000-0000-0000-000000000002','Bột','Bột','ACTIVE'),
  ('30000000-0000-0000-0000-000000000003','Nước','Nước','ACTIVE'),
  ('30000000-0000-0000-0000-000000000004','Gia vị','Gia vị','ACTIVE');
insert into public.ingredients values
  ('10000000-0000-0000-0000-000000000001', 'Gạo', 'kg', 110),
  ('10000000-0000-0000-0000-000000000002', 'Bột', 'g', 20),
  ('10000000-0000-0000-0000-000000000003', 'Nước', 'l', 20);
insert into public.inventory_batches values
  ('40000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001',5,current_date-1,now(),10,'B1'),
  ('40000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001',3,current_date+1,now(),10,'B1'),
  ('40000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000001',2,current_date+2,now(),20,'Hầm B1'),
  ('40000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-000000000001',100,current_date,now(),10,'T1'),
  ('40000000-0000-0000-0000-000000000005','10000000-0000-0000-0000-000000000002',20,current_date+1,now(),1,'B1'),
  ('40000000-0000-0000-0000-000000000006','10000000-0000-0000-0000-000000000003',20,current_date+1,now(),1,'B1');
insert into public.hnm_therapeutic_orders(id,order_date,meal_session,diet_code,status)
select md5('clinical-fefo-order-' || n)::uuid, current_date, 'Trua', 'Chao', 'Pending'
from generate_series(1,50) n;

do $$
declare
  batch uuid;
  ids uuid[];
  bom uuid;
  result uuid[];
  failure text;
  v_export_id uuid;
begin
  if has_function_privilege('authenticated', 'public.fn_update_therapeutic_order_status_without_export(uuid,uuid[],text,uuid)', 'execute')
    or has_function_privilege('authenticated', 'public.fn_process_export_fefo_internal(uuid,text,date,text,text,jsonb,text[])', 'execute')
    or has_function_privilege('authenticated', 'public.fn_deliver_therapeutic_orders_without_export(uuid,uuid[],uuid)', 'execute') then
    raise exception 'Internal write function is exposed';
  end if;
  select min(production_batch_id::text)::uuid, array_agg(id order by id)
    into batch, ids from public.hnm_therapeutic_orders;
  failure := null;
  begin
    perform public.fn_update_therapeutic_order_status(batch, ids, 'PREPARING', '20000000-0000-0000-0000-000000000001');
  exception when others then failure := sqlerrm; end;
  if failure is null or failure not like '%chưa có BOM được duyệt%' then raise exception 'Missing BOM was not rejected: %', failure; end if;
  failure := null;
  begin
    perform public.fn_deliver_therapeutic_orders(batch, ids, '20000000-0000-0000-0000-000000000025');
  exception when others then failure := sqlerrm; end;
  if failure is null or failure not like '%chưa có phiếu xuất BOM%' then
    raise exception 'Delivery without BOM export was not rejected: %', failure;
  end if;
  bom := public.fn_create_dish_bom('30000000-0000-0000-0000-000000000001',
    '[{"ingredient_id":"10000000-0000-0000-0000-000000000001","unit":"kg","quantity_per_serving":0.1,"waste_percent":5}]',
    '20000000-0000-0000-0000-000000000002');
  perform public.fn_approve_dish_bom(bom, '20000000-0000-0000-0000-000000000003');
  failure := null;
  begin
    perform public.fn_update_therapeutic_order_status(batch, ids, 'PREPARING', '20000000-0000-0000-0000-000000000001');
  exception when others then failure := sqlerrm; end;
  if failure is null or failure not like '%Không đủ tồn lô%' or (select count(*) from public.stock_exports) <> 0
    or (select count(*) from public.hnm_therapeutic_orders where status <> 'Pending') <> 0
    or (select qty from public.inventory_batches where id = '40000000-0000-0000-0000-000000000002') <> 3 then
    raise exception 'Insufficient warehouse stock was not rolled back: %', failure;
  end if;
  update public.inventory_batches set qty = 7 where id = '40000000-0000-0000-0000-000000000003';
  perform set_config('test.actor_role', 'QA', true);
  result := public.fn_prepare_therapeutic_orders_bom_fefo(batch, ids, '20000000-0000-0000-0000-000000000001');
  if public.fn_prepare_therapeutic_orders_bom_fefo(batch, ids, '20000000-0000-0000-0000-000000000001') <> result then
    raise exception 'Retry result differs';
  end if;
  select e.export_id into v_export_id from public.therapeutic_bom_exports e
    where e.batch_id = batch and e.bom_version_id = bom and e.servings = 50;
  if v_export_id is null or (select count(*) from public.stock_exports) <> 1
    or (select sum(quantity) from public.fefo_export_allocations a where a.export_id = v_export_id) <> 5.25
    or (select qty from public.inventory_batches where id = '40000000-0000-0000-0000-000000000001') <> 5
    or (select qty from public.inventory_batches where id = '40000000-0000-0000-0000-000000000002') <> 0
    or (select qty from public.inventory_batches where id = '40000000-0000-0000-0000-000000000003') <> 4.75
    or (select qty from public.inventory_batches where id = '40000000-0000-0000-0000-000000000004') <> 100
    or (select count(*) from public.hnm_therapeutic_orders where status = 'Processing') <> 50 then
    raise exception 'B1 BOM FEFO allocation, status, or retry mismatch';
  end if;
  failure := null;
  begin
    perform public.fn_update_therapeutic_order_status(batch, ids[1:1], 'PREPARING', '20000000-0000-0000-0000-000000000001');
  exception when others then failure := sqlerrm; end;
  if failure is null or failure not like '%Khóa chống trùng%' then raise exception 'Changed retry accepted: %', failure; end if;
  perform public.fn_update_therapeutic_order_status(batch, ids, 'PACKAGED', '20000000-0000-0000-0000-000000000004');
  if (select status from public.production_batches where batch_id = batch) <> 'PACKAGED' then
    raise exception 'Packaging failed after export';
  end if;
  failure := null;
  begin
    perform public.fn_deliver_therapeutic_orders(batch, ids, '20000000-0000-0000-0000-000000000020');
  exception when others then failure := sqlerrm; end;
  if failure is null or failure not like '%chưa có nhật ký CCP đạt%'
    or (select status from public.production_batches where batch_id = batch) <> 'PACKAGED' then
    raise exception 'Delivery bypassed QA or did not roll back: %', failure;
  end if;
  perform public.fn_record_ccp_log('20000000-0000-0000-0000-000000000021',
    'Nhiệt độ tâm thức ăn (Nấu chín)',70,100,80,true,null,batch);
  for step in 1..3 loop
    perform public.fn_record_three_step_inspection(
      ('20000000-0000-0000-0000-' || lpad((21 + step)::text,12,'0'))::uuid,
      step,'Chao',batch,'test',100,4,'test');
  end loop;
  result := public.fn_deliver_therapeutic_orders(batch, ids, '20000000-0000-0000-0000-000000000020');
  if public.fn_deliver_therapeutic_orders(batch, ids, '20000000-0000-0000-0000-000000000020') <> result
    or (select status from public.production_batches where batch_id = batch) <> 'DELIVERED'
    or (select delivered_qty from public.production_batches where batch_id = batch) <> 50 then
    raise exception 'QA delivery or retry mismatch';
  end if;
end;
$$;

do $$
declare
  bom uuid;
  batch uuid;
  ids uuid[];
  failure text;
begin
  perform set_config('test.actor_role', 'ADMIN', true);
  bom := public.fn_create_dish_bom('30000000-0000-0000-0000-000000000002',
    '[{"ingredient_id":"10000000-0000-0000-0000-000000000002","unit":"g","quantity_per_serving":0.5,"waste_percent":0}]',
    '20000000-0000-0000-0000-000000000005');
  perform public.fn_approve_dish_bom(bom, '20000000-0000-0000-0000-000000000006');
  insert into public.hnm_therapeutic_orders values
    ('50000000-0000-0000-0000-000000000001',current_date,'Trua','Bột','Pending',null),
    ('50000000-0000-0000-0000-000000000004',current_date,'Trua','Bột','Pending',null);
  select production_batch_id, array[id] into batch, ids from public.hnm_therapeutic_orders where id='50000000-0000-0000-0000-000000000001';
  perform public.fn_update_therapeutic_order_status(batch, ids, 'PREPARING', '20000000-0000-0000-0000-000000000007');
  if (select qty from public.inventory_batches where id='40000000-0000-0000-0000-000000000005') <> 19 then
    raise exception 'Gram rounding is not nearest integer, half up';
  end if;
  failure := null;
  begin
    perform public.fn_update_therapeutic_order_status(batch, array['50000000-0000-0000-0000-000000000004'::uuid],
      'PACKAGED', '20000000-0000-0000-0000-000000000026');
  exception when others then failure := sqlerrm; end;
  if failure is null or failure not like '%chưa có phiếu xuất BOM%' then
    raise exception 'Packaging without BOM export was not rejected: %', failure;
  end if;
  perform public.fn_prepare_therapeutic_orders_bom_fefo(batch, array['50000000-0000-0000-0000-000000000004'::uuid],
    '20000000-0000-0000-0000-000000000027');
  if (select qty from public.inventory_batches where id='40000000-0000-0000-0000-000000000005') <> 18
    or (select count(*) from public.therapeutic_bom_exports e where e.batch_id=batch) <> 2 then
    raise exception 'Partial clinical starts did not each issue their own rounded BOM';
  end if;
  bom := public.fn_create_dish_bom('30000000-0000-0000-0000-000000000003',
    '[{"ingredient_id":"10000000-0000-0000-0000-000000000003","unit":"l","quantity_per_serving":1,"waste_percent":0}]',
    '20000000-0000-0000-0000-000000000008');
  perform public.fn_approve_dish_bom(bom, '20000000-0000-0000-0000-000000000009');
  insert into public.hnm_therapeutic_orders values ('50000000-0000-0000-0000-000000000002',current_date,'Trua','Nước','Pending',null);
  select production_batch_id, array[id] into batch, ids from public.hnm_therapeutic_orders where id='50000000-0000-0000-0000-000000000002';
  failure := null;
  begin
    perform public.fn_update_therapeutic_order_status(batch, ids, 'PREPARING', '20000000-0000-0000-0000-000000000010');
  exception when others then failure := sqlerrm; end;
  if failure is null or failure not like '%chưa được hỗ trợ làm tròn%' then raise exception 'Unsupported unit was accepted: %', failure; end if;
  if (select status from public.hnm_therapeutic_orders where id=ids[1]) <> 'Pending' then
    raise exception 'Unsupported unit changed order status';
  end if;
  bom := public.fn_create_dish_bom('30000000-0000-0000-0000-000000000004',
    '[{"ingredient_id":"10000000-0000-0000-0000-000000000001","unit":"kg","quantity_per_serving":0.0005,"waste_percent":0}]',
    '20000000-0000-0000-0000-000000000011');
  perform public.fn_approve_dish_bom(bom, '20000000-0000-0000-0000-000000000012');
  insert into public.hnm_therapeutic_orders values ('50000000-0000-0000-0000-000000000003',current_date,'Trua','Gia vị','Pending',null);
  select production_batch_id, array[id] into batch, ids from public.hnm_therapeutic_orders where id='50000000-0000-0000-0000-000000000003';
  perform public.fn_update_therapeutic_order_status(batch, ids, 'PREPARING', '20000000-0000-0000-0000-000000000013');
  if (select qty from public.inventory_batches where id='40000000-0000-0000-0000-000000000003') <> 4.749 then
    raise exception 'Kilogram rounding is not nearest 0.001, half up';
  end if;
end;
$$;
rollback;
select 'Synthetic clinical BOM FEFO staging transaction passed and rolled back' as result;
