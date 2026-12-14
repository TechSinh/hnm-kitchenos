-- NHÁP Đường B1 (khóa text) — CHƯA APPLY production. Chỉ dùng rà soát + test PGlite.
-- Đã chốt: B1 cột song song, đổi PK khi 2 bảng 0 dòng, hàm riêng dish_text, giữ anon đóng.
-- Điều kiện apply còn thiếu: tồn lô thật >0, danh sách món BOM rõ, backup >0 byte.

-- 1) Nền text cho BOM và phân bổ FEFO
alter table public.dish_bom_items add column if not exists ingredient_code text;
alter table public.fefo_export_allocations add column if not exists ingredient_code text;

-- 2) Đổi PK (chỉ an toàn khi 0 dòng; migration thật sẽ guard bằng DO block ở bản chốt)
alter table public.dish_bom_items drop constraint if exists dish_bom_items_pkey;
alter table public.dish_bom_items
  add constraint dish_bom_items_pkey primary key (bom_version_id, ingredient_code);
alter table public.dish_bom_items alter column ingredient_id drop not null;
alter table public.fefo_export_allocations alter column ingredient_id drop not null;
create index if not exists dish_bom_items_ingredient_code_idx
  on public.dish_bom_items (ingredient_code);
create index if not exists fefo_export_allocations_ingredient_code_idx
  on public.fefo_export_allocations (ingredient_code);

-- 3) Chống trừ đôi khi replay offline
alter table public.stock_exports
  add column if not exists source_transaction_id uuid references public.sales_transactions(id) on delete restrict;
create unique index if not exists stock_exports_source_transaction_idx
  on public.stock_exports (source_transaction_id) where source_transaction_id is not null;

create table if not exists public.pos_stock_deductions (
  transaction_id uuid primary key references public.sales_transactions(id) on delete restrict,
  export_id uuid references public.stock_exports(id) on delete restrict,
  status text not null default 'PENDING' check (status in ('PENDING','APPLIED')),
  created_at timestamptz not null default now()
);
alter table public.pos_stock_deductions enable row level security;
revoke all on public.pos_stock_deductions from public, anon, authenticated;

-- 4) Hàm trừ kho POS theo BOM text: phái sinh từ 20261211130000 (uuid), đổi khóa thành text.
--    Kiểm tra auth/role/idempotency/tổng nguyên đồng giữ nguyên như bản gốc.
create or replace function public.fn_create_pos_transaction_dish_text(
  p_catalog_source text,
  p_items jsonb,
  p_method text,
  p_amount_collected numeric,
  p_customer_type text,
  p_floor smallint,
  p_location text,
  p_origin_user_id uuid,
  p_idempotency_key uuid
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_method text;
  v_customer_type text := nullif(btrim(p_customer_type), '');
  v_location text := nullif(btrim(p_location), '');
  v_request jsonb;
  v_existing_id uuid;
  v_existing_request jsonb;
  v_item jsonb;
  v_item_id text;
  v_quantity numeric;
  v_unit_price numeric;
  v_item_total numeric;
  v_total numeric := 0;
  v_items jsonb := '[]'::jsonb;
  v_item_name text;
  v_category text;
  v_station_name text;
  v_unit text;
  v_menu_item record;
  v_dish record;
  v_dish_uuid uuid;
  v_bom_version_id uuid;
  v_needed jsonb := '{}'::jsonb;
  v_need_code text;
  v_need_qty numeric;
  v_cur numeric;
  v_bom_item record;
  v_warehouses text[] := array['Hầm B1', 'Kho SOP', 'Kho chia suất'];
  v_export_id uuid;
  v_export_code text;
  v_total_value numeric := 0;
  v_remaining numeric;
  v_taken numeric;
  v_batch record;
  v_summary_qty numeric;
  v_vnd_total numeric;
begin
  if v_user_id is null then
    raise exception 'Authentication is required to record a POS transaction';
  end if;

  if p_origin_user_id is distinct from v_user_id then
    raise exception 'POS transactions must be submitted by the cashier who created them';
  end if;

  if coalesce(public.get_user_role(v_user_id), '') not in ('ADMIN', 'CASHIER') then
    raise exception 'Only ADMIN or CASHIER can record a POS transaction';
  end if;

  if p_idempotency_key is null then
    raise exception 'An idempotency key is required';
  end if;

  if p_catalog_source is null or p_catalog_source not in ('DISH', 'MENU') then
    raise exception 'Unsupported POS catalog source';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'A POS transaction must contain at least one item';
  end if;

  v_method := case upper(btrim(coalesce(p_method, '')))
    when 'TRANSFER' then 'QR_TRANSFER'
    else upper(btrim(coalesce(p_method, '')))
  end;
  if v_method not in ('CASH', 'QR_TRANSFER') then
    raise exception 'Unsupported POS payment method';
  end if;

  if v_customer_type is null or length(v_customer_type) > 50 then
    raise exception 'A valid customer type is required';
  end if;

  if p_amount_collected is null or p_amount_collected < 0 then
    raise exception 'Collected amount must be zero or greater';
  end if;

  if p_floor is not null and p_floor < 1 then
    raise exception 'Floor must be a positive number';
  end if;

  v_request := jsonb_build_object(
    'catalog_source', p_catalog_source,
    'items', p_items,
    'method', v_method,
    'amount_collected', p_amount_collected,
    'customer_type', v_customer_type,
    'floor', p_floor,
    'location', v_location
  );

  perform pg_advisory_xact_lock(3, hashtext(p_idempotency_key::text));

  select id, idempotency_payload
    into v_existing_id, v_existing_request
    from public.sales_transactions
   where idempotency_key = p_idempotency_key;

  if found then
    if v_existing_request is distinct from v_request then
      raise exception 'Idempotency key was already used for a different POS transaction';
    end if;
    return v_existing_id;
  end if;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    if jsonb_typeof(v_item) <> 'object' then
      raise exception 'Each POS item must be an object';
    end if;

    v_item_id := nullif(btrim(v_item->>'item_id'), '');
    if v_item_id is null then
      raise exception 'Each POS item must include an item_id';
    end if;

    begin
      v_quantity := (v_item->>'quantity')::numeric;
    exception when invalid_text_representation or numeric_value_out_of_range then
      raise exception 'POS item quantity must be a valid positive integer';
    end;

    if v_quantity is null or v_quantity < 1 or v_quantity <> trunc(v_quantity) or v_quantity > 10000 then
      raise exception 'POS item quantity must be a positive integer no greater than 10000';
    end if;

    if p_catalog_source = 'DISH' then
      select dish_id, id, coalesce(nullif(btrim(dish_name), ''), nullif(btrim(name), '')) as item_name,
             coalesce(category, '') as item_category, standard_price
        into v_dish
        from public.dishes
       where (dish_id::text = v_item_id or id::text = v_item_id)
         and status = 'ACTIVE'
       order by case when dish_id::text = v_item_id then 0 else 1 end
       limit 1;

      if not found then
        raise exception 'POS item % is no longer active', v_item_id;
      end if;

      v_item_id := coalesce(v_dish.dish_id::text, v_dish.id::text);
      v_item_name := v_dish.item_name;
      v_category := v_dish.item_category;
      v_station_name := '';
      v_unit := '';
      v_unit_price := coalesce(v_dish.standard_price, 0);
      v_dish_uuid := v_dish.id;

      select id into v_bom_version_id
        from public.dish_bom_versions
       where dish_id = v_dish_uuid and status = 'APPROVED'
       limit 1;
      if v_bom_version_id is null then
        raise exception 'POS dish % has no APPROVED BOM; cannot deduct stock', v_item_id;
      end if;

      for v_bom_item in
        select ingredient_code, quantity_per_serving, waste_percent
          from public.dish_bom_items
         where bom_version_id = v_bom_version_id
           and ingredient_code is not null
      loop
        v_cur := (v_needed ->> v_bom_item.ingredient_code)::numeric;
        if v_cur is null then v_cur := 0; end if;
        v_needed := jsonb_set(v_needed, array[v_bom_item.ingredient_code],
          to_jsonb(v_cur + v_quantity * v_bom_item.quantity_per_serving
                   * (1 + coalesce(v_bom_item.waste_percent, 0) / 100)));
      end loop;
      if not exists (
        select 1 from public.dish_bom_items
         where bom_version_id = v_bom_version_id and ingredient_code is not null
      ) then
        raise exception 'POS dish % APPROVED BOM has no text lines; cannot deduct stock', v_item_id;
      end if;
    else
      select id::text as item_id, item_name, category, station_name, price, unit
        into v_menu_item
        from public.hnm_menu_items
       where id::text = v_item_id
         and is_active = true
       limit 1;

      if not found then
        raise exception 'POS menu item % is no longer active', v_item_id;
      end if;

      v_item_id := v_menu_item.item_id;
      v_item_name := v_menu_item.item_name;
      v_category := coalesce(v_menu_item.category, '');
      v_station_name := coalesce(v_menu_item.station_name, '');
      v_unit := coalesce(v_menu_item.unit, '');
      v_unit_price := coalesce(v_menu_item.price, 0);
    end if;

    if v_item_name is null or v_unit_price < 0 then
      raise exception 'POS catalog item % has invalid name or price', v_item_id;
    end if;

    v_item_total := round(v_unit_price * v_quantity, 2);
    v_total := v_total + v_item_total;
    v_items := v_items || jsonb_build_array(jsonb_build_object(
      'id', v_item_id,
      'product_id', v_item_id,
      'item_name', v_item_name,
      'product_name', v_item_name,
      'category', v_category,
      'station_name', v_station_name,
      'unit', v_unit,
      'unit_price', v_unit_price,
      'selling_price', v_unit_price,
      'quantity', v_quantity,
      'total_price', v_item_total
    ));
  end loop;

  if p_amount_collected < v_total then
    raise exception 'Collected amount is less than the server-calculated transaction total';
  end if;

  if v_method = 'QR_TRANSFER' and p_amount_collected <> v_total then
    raise exception 'Transferred amount must equal the server-calculated transaction total';
  end if;

  v_vnd_total := round(v_total, 0);
  if v_total <> v_vnd_total then
    raise exception 'POS transaction total must be whole VND, got %', v_total;
  end if;

  insert into public.sales_transactions (
    items_json, method, total_gross_amount, amount_collected,
    customer_type, status, floor, location, created_by,
    idempotency_key, idempotency_payload
  )
  values (
    v_items, v_method, v_vnd_total, p_amount_collected,
    v_customer_type, 'COMPLETED', p_floor, v_location, v_user_id,
    p_idempotency_key, v_request
  )
  returning id into v_existing_id;

  insert into public.pos_stock_deductions(transaction_id, status)
  values (v_existing_id, 'PENDING')
  on conflict (transaction_id) do nothing;

  if p_catalog_source = 'DISH' and v_needed <> '{}'::jsonb then
    perform pg_advisory_xact_lock(73, hashtext(p_idempotency_key::text));

    v_export_code := 'POS-' || p_idempotency_key::text;
    insert into public.stock_exports(export_code, export_date, export_type, notes, items, created_by, total_value, source_transaction_id)
    values (v_export_code, current_date, 'POS_SALE',
            'POS sale via fn_create_pos_transaction_dish_text (idempotency ' || p_idempotency_key::text || ')',
            v_needed, v_user_id, 0, v_existing_id)
    returning id into v_export_id;

    for v_need_code, v_need_qty in
      select key, value::numeric from jsonb_each_text(v_needed)
    loop
      select stock_quantity into v_summary_qty
        from public.ingredients where ingredient_id::text = v_need_code for update;
      if not found or v_summary_qty is null or v_summary_qty < v_need_qty then
        raise exception 'Không đủ tồn tổng nguyên liệu % cho giao dịch POS', v_need_code;
      end if;

      v_remaining := v_need_qty;
      for v_batch in
        select b.id, b.qty, b.unit_cost, b.expiry_date
          from public.inventory_batches b
         where b.ingredient_id::text = v_need_code and b.qty > 0
           and b.warehouse = any(v_warehouses)
           and (b.expiry_date is null or b.expiry_date >= current_date)
         order by b.expiry_date asc nulls last, b.received_at asc nulls last, b.id asc
         for update
      loop
        exit when v_remaining <= 0;
        if v_batch.unit_cost is null or v_batch.unit_cost < 0 then
          raise exception 'Lô % thiếu đơn giá hợp lệ', v_batch.id;
        end if;
        v_taken := least(v_remaining, v_batch.qty);
        update public.inventory_batches set qty = qty - v_taken where id = v_batch.id;
        insert into public.fefo_export_allocations(export_id, batch_id, ingredient_code, quantity, unit_cost, expiry_date)
        values (v_export_id, v_batch.id, v_need_code, v_taken, v_batch.unit_cost, v_batch.expiry_date);
        v_total_value := v_total_value + v_taken * v_batch.unit_cost;
        v_remaining := v_remaining - v_taken;
      end loop;
      if v_remaining > 0 then
        raise exception 'Không đủ tồn lô khả dụng FEFO cho nguyên liệu %', v_need_code;
      end if;
      update public.ingredients set stock_quantity = stock_quantity - v_need_qty
       where ingredient_id::text = v_need_code;
    end loop;

    update public.stock_exports set total_value = round(v_total_value, 2)
     where id = v_export_id;
    insert into public.fefo_export_requests(idempotency_key, created_by, export_id, export_code, export_date, export_type, notes, warehouses, items)
    values (p_idempotency_key, v_user_id, v_export_id, v_export_code, current_date, 'POS_SALE',
            'POS sale via fn_create_pos_transaction_dish_text', v_warehouses, v_needed)
    on conflict (idempotency_key) do nothing;

    update public.pos_stock_deductions set export_id = v_export_id, status = 'APPLIED'
     where transaction_id = v_existing_id;
  else
    update public.pos_stock_deductions set status = 'APPLIED'
     where transaction_id = v_existing_id;
  end if;

  return v_existing_id;
end;
$$;

revoke all on function public.fn_create_pos_transaction_dish_text(text, jsonb, text, numeric, text, smallint, text, uuid, uuid) from public, anon;
grant execute on function public.fn_create_pos_transaction_dish_text(text, jsonb, text, numeric, text, smallint, text, uuid, uuid) to authenticated;
notify pgrst, 'reload schema';
