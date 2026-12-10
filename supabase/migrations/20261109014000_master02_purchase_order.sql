alter table public.purchase_orders
  add column if not exists master02_key uuid,
  add column if not exists master02_request jsonb;
create unique index if not exists purchase_orders_master02_key_idx on public.purchase_orders(master02_key) where master02_key is not null;
alter table public.purchase_order_details
  add column if not exists clean_norm_per_serving numeric,
  add column if not exists estimated_servings numeric,
  add column if not exists recovery_rate numeric,
  add column if not exists approved_buffer_rate numeric,
  add column if not exists package_size numeric;

create function public.fn_master02_quantity(p_norm numeric, p_servings numeric, p_recovery numeric, p_buffer numeric, p_package numeric)
returns numeric language plpgsql immutable as $$
declare numerator numeric; denominator numeric;
begin
  if p_norm is null or p_servings is null or p_recovery is null
    or p_norm::text in ('NaN','Infinity','-Infinity') or p_servings::text in ('NaN','Infinity','-Infinity') or p_recovery::text in ('NaN','Infinity','-Infinity')
    or p_norm <= 0 or p_servings <= 0 or p_recovery <= 0 then
    raise exception 'MISSING_CORE_PO_DATA: Cần định mức sạch, số suất và tỷ lệ thu hồi lớn hơn 0';
  end if;
  if p_recovery > 1 or p_buffer is null or p_package is null
    or p_buffer::text in ('NaN','Infinity','-Infinity') or p_package::text in ('NaN','Infinity','-Infinity')
    or p_buffer < 0 or p_package <= 0 then
    raise exception 'Master 02: Tỷ lệ thu hồi, hệ số bù hoặc quy cách đóng gói không hợp lệ';
  end if;
  if greatest(scale(p_norm), scale(p_servings), scale(p_recovery), scale(p_buffer), scale(p_package)) > 8
    or greatest(p_norm, p_servings, p_buffer, p_package) >= 1000000000000 then
    raise exception 'Master 02: Giá trị quá lớn hoặc vượt quá 8 chữ số thập phân';
  end if;
  numerator := p_norm * p_servings * (1 + p_buffer);
  denominator := p_recovery * p_package;
  return (div(numerator, denominator) + case when mod(numerator, denominator) > 0 then 1 else 0 end) * p_package;
end $$;

create function public.fn_master02_guard_header() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_op = 'INSERT' then
    if new.status in ('SENT', 'ISSUED', 'RECEIVED', 'COMPLETED', 'COMPLETED_IMPORT') then
      raise exception 'MISSING_CORE_PO_DATA: Phải tạo PO nháp có chi tiết Master 02 trước khi phát hành';
    end if;
    return new;
  end if;
  if old.status in ('SENT', 'ISSUED', 'RECEIVED', 'COMPLETED', 'COMPLETED_IMPORT')
    and (new.status not in ('SENT', 'ISSUED', 'RECEIVED', 'COMPLETED', 'COMPLETED_IMPORT') or new.supplier_id is distinct from old.supplier_id
      or new.total_amount is distinct from old.total_amount or new.order_date is distinct from old.order_date or new.po_code is distinct from old.po_code) then
    raise exception 'Master 02: Không được sửa thông tin hoặc đưa PO đã phát hành về nháp';
  end if;
  if new.status in ('SENT', 'ISSUED', 'RECEIVED', 'COMPLETED', 'COMPLETED_IMPORT')
    and old.status not in ('SENT', 'ISSUED', 'RECEIVED', 'COMPLETED', 'COMPLETED_IMPORT') then
    if not exists (select 1 from public.purchase_order_details where po_id = new.po_id) then
      raise exception 'MISSING_CORE_PO_DATA: PO chưa có chi tiết';
    end if;
    if exists (
      select 1 from public.purchase_order_details d where d.po_id = new.po_id
      and (d.quantity is distinct from public.fn_master02_quantity(d.clean_norm_per_serving, d.estimated_servings, d.recovery_rate, d.approved_buffer_rate, d.package_size))
    ) then
      raise exception 'Master 02: Số lượng không khớp công thức';
    end if;
  end if;
  return new;
end $$;

create trigger master02_guard_header before insert or update on public.purchase_orders
for each row execute function public.fn_master02_guard_header();

create function public.fn_master02_guard_details() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare status_value text;
begin
  if tg_op <> 'INSERT' then
    select status into status_value from public.purchase_orders where po_id = old.po_id for update;
    if not found and tg_op = 'DELETE' then return old; end if;
    if status_value is distinct from 'DRAFT' then raise exception 'Master 02: Không được sửa chi tiết PO đã phát hành'; end if;
  end if;
  if tg_op <> 'DELETE' then
    select status into status_value from public.purchase_orders where po_id = new.po_id for update;
    if status_value is distinct from 'DRAFT' then raise exception 'Master 02: Chỉ được thêm chi tiết vào PO nháp'; end if;
    return new;
  end if;
  return old;
end $$;

create trigger master02_guard_details before insert or update or delete on public.purchase_order_details
for each row execute function public.fn_master02_guard_details();

create function public.fn_create_master02_po(p_key uuid, p_request jsonb)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  existing public.purchase_orders%rowtype;
  header public.purchase_orders%rowtype;
  item jsonb;
  qty numeric;
  unit_price numeric;
  sum_total numeric := 0;
  item_row public.purchase_order_details%rowtype;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') <> 'ADMIN' then raise exception 'Chỉ ADMIN được phát hành PO'; end if;
  if p_key is null or jsonb_typeof(p_request) is distinct from 'object'
    or nullif(btrim(p_request->>'po_code'), '') is null or nullif(p_request->>'supplier_id','') is null
    or nullif(p_request->>'order_date','') is null or jsonb_typeof(p_request->'items') is distinct from 'array' then
    raise exception 'Thông tin PO không hợp lệ';
  end if;
  if jsonb_array_length(p_request->'items') not between 1 and 500 then raise exception 'PO phải có từ 1 đến 500 dòng'; end if;
  perform pg_advisory_xact_lock(14, hashtext(p_key::text));
  select * into existing from public.purchase_orders where master02_key = p_key;
  if found then
    if existing.master02_request is distinct from p_request then raise exception 'Khóa chống trùng đã được dùng cho PO khác'; end if;
    return existing.po_id;
  end if;
  if not exists (select 1 from public.suppliers where supplier_id::text = p_request->>'supplier_id' and status = 'ACTIVE') then
    raise exception 'Nhà cung cấp không tồn tại hoặc không hoạt động';
  end if;
  for item in select value from jsonb_array_elements(p_request->'items') loop
    if nullif(item->>'ingredient_id','') is null or not exists (select 1 from public.ingredients where ingredient_id::text = item->>'ingredient_id') then raise exception 'Nguyên liệu không hợp lệ'; end if;
    qty := public.fn_master02_quantity(nullif(item->>'cleanNormPerServing','')::numeric, nullif(item->>'estimatedServings','')::numeric,
      nullif(item->>'recoveryRate','')::numeric, nullif(item->>'approvedBufferRate','')::numeric, nullif(item->>'packageSize','')::numeric);
    unit_price := nullif(item->>'unit_price','')::numeric;
    if unit_price is null or unit_price::text in ('NaN','Infinity','-Infinity') or unit_price < 0 then raise exception 'Đơn giá không hợp lệ'; end if;
    sum_total := sum_total + qty * unit_price;
  end loop;
  header := jsonb_populate_record(null::public.purchase_orders, jsonb_build_object('supplier_id', p_request->>'supplier_id'));
  insert into public.purchase_orders(po_code,supplier_id,order_date,notes,total_amount,status,master02_key,master02_request)
  values (btrim(p_request->>'po_code'),header.supplier_id,(p_request->>'order_date')::date,nullif(p_request->>'notes',''),sum_total,'DRAFT',p_key,p_request)
  returning * into header;
  for item in select value from jsonb_array_elements(p_request->'items') loop
    qty := public.fn_master02_quantity((item->>'cleanNormPerServing')::numeric,(item->>'estimatedServings')::numeric,
      (item->>'recoveryRate')::numeric,(item->>'approvedBufferRate')::numeric,(item->>'packageSize')::numeric);
    item_row := jsonb_populate_record(null::public.purchase_order_details, jsonb_build_object('ingredient_id', item->>'ingredient_id'));
    insert into public.purchase_order_details(po_id,ingredient_id,quantity,unit,unit_price,total_price,clean_norm_per_serving,estimated_servings,recovery_rate,approved_buffer_rate,package_size)
    select header.po_id,item_row.ingredient_id,qty,i.unit,(item->>'unit_price')::numeric,qty*(item->>'unit_price')::numeric,
      (item->>'cleanNormPerServing')::numeric,(item->>'estimatedServings')::numeric,(item->>'recoveryRate')::numeric,(item->>'approvedBufferRate')::numeric,(item->>'packageSize')::numeric
    from public.ingredients i where i.ingredient_id::text = item->>'ingredient_id';
  end loop;
  update public.purchase_orders set status='DRAFT' where po_id=header.po_id;
  return header.po_id;
end $$;

revoke all on function public.fn_create_master02_po(uuid,jsonb) from public, anon;
grant execute on function public.fn_create_master02_po(uuid,jsonb) to authenticated;
notify pgrst, 'reload schema';
