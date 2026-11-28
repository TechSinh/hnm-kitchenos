-- Ưu tiên chạy trên Staging. BEGIN/ROLLBACK không loại trừ khóa, sequence hoặc tác dụng ngoài DB.
-- SQL Editor quản trị: giả lập claim ADMIN chỉ trong giao dịch; không xác thực phiên thật hoặc RLS.
-- Script không được chạy cùng thao tác COMMIT của công cụ SQL.
begin;
do $$
begin
  if current_user in ('anon', 'authenticated', 'service_role') then
    raise exception 'Dry run chỉ dành cho kết nối SQL quản trị tin cậy';
  end if;
  if not exists (
    select 1 from auth.users
    where id='68dc02b8-a96a-4cf0-8dac-818cb88a3412'::uuid
      and lower(email)='admin@hnm.vn' and email_confirmed_at is not null
      and deleted_at is null and (banned_until is null or banned_until <= clock_timestamp())
  ) or coalesce(public.get_user_role('68dc02b8-a96a-4cf0-8dac-818cb88a3412'::uuid), '') <> 'ADMIN' then
    raise exception 'Tài khoản ADMIN dry run không tồn tại, không hợp lệ hoặc chưa được cấp quyền';
  end if;
  perform set_config('request.jwt.claim.sub', '68dc02b8-a96a-4cf0-8dac-818cb88a3412', true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', '{"sub":"68dc02b8-a96a-4cf0-8dac-818cb88a3412","role":"authenticated","email":"admin@hnm.vn"}', true);
end $$;
do $$
declare
  actor uuid := auth.uid();
  ingredient uuid := 'a1100000-0000-4000-8000-000000000001';
  dish uuid := gen_random_uuid();
  order_id uuid := gen_random_uuid();
  receipt_key uuid := gen_random_uuid();
  status_key uuid := gen_random_uuid();
  dish_label text := 'DRY-RUN-' || dish::text;
  batch uuid;
  inventory_batch uuid;
  bom uuid;
  exported uuid;
  thaw public.hnm_food_safety_logs%rowtype;
begin
  if actor is null or coalesce(public.get_user_role(actor), '') <> 'ADMIN' then
    raise exception 'Không thiết lập được ngữ cảnh ADMIN cho dry run';
  end if;
  if exists (
    select 1 from (values ('ingredients'),('inventory_batches')) required(table_name)
    where not exists (select 1 from information_schema.columns c where c.table_schema='public'
      and c.table_name=required.table_name and c.column_name='ingredient_id' and c.udt_name='uuid')
  ) then raise exception 'Schema nguyên liệu/lô chưa nâng cấp UUID'; end if;
  if not exists (
    select 1 from public.ingredients where ingredient_id::text=ingredient::text
      and item_name='Thịt mẫu' and unit='kg' and stock_quantity=0 for update
  ) then raise exception 'Cần nguyên liệu mẫu thịt kg có tồn tổng bằng 0'; end if;
  if exists (select 1 from public.inventory_batches where ingredient_id::text=ingredient::text)
     or exists (select 1 from public.inventory_batches where batch_code='LOT-TEST-001') then
    raise exception 'Nguyên liệu mẫu hoặc mã LOT-TEST-001 đã có lô; không chạy trên dữ liệu đang sử dụng';
  end if;
  inventory_batch := public.fn_receive_ingredient_batch_v2(
    receipt_key, ingredient, 'LOT-TEST-001', 50.000, current_date + 7, 15000.00, now()
  );
  if not exists (select 1 from public.inventory_batches
    where id=inventory_batch and qty=50.000 and batch_code='LOT-TEST-001'
      and expiry_date=current_date+7 and unit_cost=15000.00 and warehouse='Hầm B1')
    or (select stock_quantity from public.ingredients where ingredient_id::text=ingredient::text) <> 50.000 then
    raise exception 'Nhập kho không khớp số lượng, giá hoặc kho';
  end if;
  insert into public.dishes(id,name,dish_name,status) values (dish,dish_label,dish_label,'ACTIVE');
  bom := public.fn_create_dish_bom(dish, jsonb_build_array(jsonb_build_object(
    'ingredient_id',ingredient::text,'unit','kg','quantity_per_serving',0.1,'waste_percent',0
  )), gen_random_uuid());
  perform public.fn_approve_dish_bom(bom, gen_random_uuid());
  insert into public.hnm_therapeutic_orders(
    id,patient_pid,patient_name,department,room_bed,diet_code,meal_session,order_date,status
  ) values (order_id,'DRY-RUN-' || order_id::text,'Bệnh nhân thử nghiệm',
    'DRY-RUN','DRY-RUN',dish_label,'SESSION_03',current_date,'Pending')
  returning production_batch_id into batch;
  if batch is null then raise exception 'Y lệnh không tạo mẻ lâm sàng'; end if;
  perform public.fn_update_therapeutic_order_status(batch, array[order_id], 'PREPARING', status_key);
  select export_id into exported from public.therapeutic_bom_exports
    where batch_id=batch and status_request_key=status_key and bom_version_id=bom;
  if exported is null
    or not exists (select 1 from public.stock_exports where id=exported)
    or not exists (select 1 from public.fefo_export_allocations
      where export_id=exported and batch_id=inventory_batch and quantity=0.1)
    or (select qty from public.inventory_batches where id=inventory_batch) <> 49.9
    or (select stock_quantity from public.ingredients where ingredient_id::text=ingredient::text) <> 49.9
    or not exists (select 1 from public.hnm_therapeutic_orders where id=order_id and upper(status)='PROCESSING') then
    raise exception 'Xuất BOM FEFO hoặc trạng thái y lệnh không khớp';
  end if;
  thaw := public.fn_record_food_safety_log(gen_random_uuid(),'THAW',jsonb_build_object(
    'ingredient','Thịt mẫu', 'method','RUNNING_WATER_UNDER_21C',
    'start',now()-interval '30 minutes', 'end',now(), 'temperature',20,
    'bansConfirmed',true, 'roomTemp',false, 'unsealedWater',false, 'mixedCooked',false,
    'refrozen',false, 'indefiniteWait',false, 'sealedBag',true, 'cookImmediately',true
  ));
  if thaw.id is null or thaw.note not like 'Rã đông Nước chảy:%' then
    raise exception 'Nhật ký rã đông SOP C.2.04/C.5.05-BM không hợp lệ';
  end if;
  raise notice 'Dry run nhập kho, FEFO và rã đông đạt; toàn bộ giao dịch sẽ được rollback.';
end $$;
rollback;
