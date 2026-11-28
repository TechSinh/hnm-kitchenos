insert into public.dishes values ('30000000-0000-0000-0000-000000000001','Chao','Chao','ACTIVE');
insert into public.ingredients values ('10000000-0000-0000-0000-000000000001','Gạo','kg',10);
insert into public.inventory_batches values
  ('40000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001',10,current_date+1,now(),1,'B1');
insert into public.hnm_therapeutic_orders(id,order_date,meal_session,diet_code,status) values
  ('50000000-0000-0000-0000-000000000001',current_date,'Trua','Chao','Pending'),
  ('50000000-0000-0000-0000-000000000002',current_date+1,'Trua','Chao','Pending');
do $$
declare bom uuid;
begin
  bom := public.fn_create_dish_bom('30000000-0000-0000-0000-000000000001',
    '[{"ingredient_id":"10000000-0000-0000-0000-000000000001","unit":"kg","quantity_per_serving":8,"waste_percent":0}]',
    '20000000-0000-0000-0000-000000000002');
  perform public.fn_approve_dish_bom(bom, '20000000-0000-0000-0000-000000000003');
end;
$$;
commit;
