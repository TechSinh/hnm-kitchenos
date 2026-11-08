create table if not exists public.fefo_export_requests (
  idempotency_key uuid primary key,
  created_by uuid not null references auth.users(id) on delete restrict,
  export_id uuid not null unique,
  export_code text not null,
  export_date date not null,
  export_type text not null,
  notes text,
  warehouses text[] not null,
  items jsonb not null
);

create table if not exists public.fefo_export_allocations (
  export_id uuid not null,
  batch_id uuid not null references public.inventory_batches(id) on delete restrict,
  ingredient_id uuid not null references public.ingredients(ingredient_id) on delete restrict,
  quantity numeric not null check (quantity > 0),
  unit_cost numeric not null check (unit_cost >= 0),
  expiry_date date,
  primary key (export_id, batch_id)
);

alter table public.fefo_export_requests enable row level security;
alter table public.fefo_export_allocations enable row level security;
revoke all on public.fefo_export_requests, public.fefo_export_allocations from public, anon, authenticated;

create or replace function public.fn_process_export_fefo_internal(
  p_idempotency_key uuid, p_export_code text, p_export_date date,
  p_export_type text, p_notes text, p_items jsonb, p_warehouses text[]
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  actor uuid := auth.uid();
  previous public.fefo_export_requests%rowtype;
  item jsonb;
  normalized jsonb;
  normalized_warehouses text[];
  ing_id uuid;
  qty numeric;
  remaining numeric;
  taken numeric;
  batch record;
  summary_qty numeric;
  v_total_value numeric := 0;
  v_export_id uuid;
begin
  if actor is null then
    raise exception 'Không xác định được người xuất kho FEFO';
  end if;
  if p_idempotency_key is null or nullif(btrim(p_export_code), '') is null
    or p_export_date is null or p_export_type is null
    or p_export_type not in ('INTERNAL_B1', 'TRANSFER_T1', 'TRANSFER_T4', 'WASTE')
    or jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'Thông tin phiếu xuất không hợp lệ';
  end if;
  if jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 500 then
    raise exception 'Phiếu xuất phải có từ 1 đến 500 dòng nguyên liệu';
  end if;
  if coalesce(cardinality(p_warehouses), 0) = 0 or cardinality(p_warehouses) > 20
    or exists (select 1 from unnest(p_warehouses) w where w is null or btrim(w) = '') then
    raise exception 'Phải chỉ định các kho xuất hợp lệ';
  end if;
  select array_agg(distinct name order by name) into normalized_warehouses
    from (
      select case btrim(w)
        when 'HAM_B1' then 'Hầm B1'
        when 'KHO_SOP' then 'Kho SOP'
        when 'KHO_CHIA' then 'Kho chia suất'
        else btrim(w)
      end as name from unnest(p_warehouses) w
    ) mapped;
  for item in select value from jsonb_array_elements(p_items) loop
    if jsonb_typeof(item) is distinct from 'object'
      or jsonb_typeof(item->'ingredient_id') is distinct from 'string'
      or jsonb_typeof(item->'quantity') is distinct from 'number' then
      raise exception 'Dòng xuất kho không hợp lệ';
    end if;
    begin
      ing_id := (item->>'ingredient_id')::uuid;
    exception when others then
      raise exception 'Mã nguyên liệu không phải định dạng UUID hợp lệ';
    end;
    if ing_id is null then
      raise exception 'Mã nguyên liệu không hợp lệ';
    end if;
    qty := (item->>'quantity')::numeric;
    if qty <= 0 or qty >= 1000000000000 or trunc(qty, 3) <> qty then
      raise exception 'Số lượng xuất phải dương và tối đa 3 chữ số thập phân';
    end if;
  end loop;

  select jsonb_agg(jsonb_build_object('ingredient_id', ingredient_id, 'quantity', quantity)
    order by ingredient_id)
    into normalized
  from (
    select (value->>'ingredient_id')::uuid as ingredient_id,
           sum((value->>'quantity')::numeric) as quantity
    from jsonb_array_elements(p_items) group by (value->>'ingredient_id')::uuid
  ) grouped;

  perform pg_advisory_xact_lock(73, hashtext(p_idempotency_key::text));
  select * into previous from public.fefo_export_requests where idempotency_key = p_idempotency_key;
  if found then
    if previous.created_by is distinct from actor
      or previous.export_code is distinct from btrim(p_export_code)
      or previous.export_date is distinct from p_export_date
      or previous.export_type is distinct from p_export_type
      or previous.notes is distinct from p_notes
      or previous.warehouses is distinct from normalized_warehouses
      or previous.items is distinct from normalized then
      raise exception 'Khóa chống trùng đã được dùng cho phiếu xuất khác';
    end if;
    return previous.export_id;
  end if;

  insert into public.stock_exports(export_code, export_date, export_type, notes, items, created_by, total_value)
    values (btrim(p_export_code), p_export_date, p_export_type, p_notes, normalized, actor, 0)
    returning id into v_export_id;

  for item in select value from jsonb_array_elements(normalized) loop
    ing_id := (item->>'ingredient_id')::uuid;
    qty := (item->>'quantity')::numeric;
    select stock_quantity into summary_qty from public.ingredients where ingredient_id = ing_id for update;
    if not found or summary_qty is null or summary_qty < qty then
      raise exception 'Nguyên liệu % không tồn tại hoặc tồn tổng không đủ', ing_id;
    end if;
    remaining := qty;
    for batch in
      select b.id, b.qty, b.unit_cost, b.expiry_date from public.inventory_batches b
      where b.ingredient_id = ing_id and b.qty > 0 and b.warehouse = any(normalized_warehouses)
        and (b.expiry_date is null or b.expiry_date >= greatest(current_date, p_export_date))
      order by b.expiry_date asc nulls last, b.received_at asc nulls last, b.id asc
      for update
    loop
      exit when remaining <= 0;
      if batch.unit_cost is null or batch.unit_cost < 0 then
        raise exception 'Lô % thiếu đơn giá hợp lệ', batch.id;
      end if;
      taken := least(remaining, batch.qty);
      update public.inventory_batches b set qty = b.qty - taken where b.id = batch.id;
      insert into public.fefo_export_allocations(export_id, batch_id, ingredient_id, quantity, unit_cost, expiry_date)
        values (v_export_id, batch.id, ing_id, taken, batch.unit_cost, batch.expiry_date);
      v_total_value := v_total_value + taken * batch.unit_cost;
      remaining := remaining - taken;
    end loop;
    if remaining > 0 then
      raise exception 'Không đủ tồn lô khả dụng FEFO cho nguyên liệu %', ing_id;
    end if;
    update public.ingredients set stock_quantity = stock_quantity - qty where ingredient_id = ing_id;
  end loop;

  update public.stock_exports set total_value = round(v_total_value, 2)
    where id = v_export_id;
  insert into public.fefo_export_requests(idempotency_key, created_by, export_id, export_code, export_date, export_type, notes, warehouses, items)
    values (p_idempotency_key, actor, v_export_id, btrim(p_export_code), p_export_date, p_export_type, p_notes, normalized_warehouses, normalized);
  return v_export_id;
end;
$$;

revoke all on function public.fn_process_export_fefo_internal(uuid, text, date, text, text, jsonb, text[]) from public, anon, authenticated;

create or replace function public.fn_process_export_fefo_v2(
  p_idempotency_key uuid, p_export_code text, p_export_date date,
  p_export_type text, p_notes text, p_items jsonb, p_warehouses text[]
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'CHEF', 'WAREHOUSE') then
    raise exception 'Không có quyền xuất kho FEFO';
  end if;
  return public.fn_process_export_fefo_internal(
    p_idempotency_key, p_export_code, p_export_date, p_export_type, p_notes, p_items, p_warehouses
  );
end;
$$;

revoke all on function public.fn_process_export_fefo_v2(uuid, text, date, text, text, jsonb, text[]) from public, anon;
grant execute on function public.fn_process_export_fefo_v2(uuid, text, date, text, text, jsonb, text[]) to authenticated;
notify pgrst, 'reload schema';