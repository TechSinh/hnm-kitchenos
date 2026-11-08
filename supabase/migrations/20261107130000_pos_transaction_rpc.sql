alter table public.sales_transactions
  add column if not exists idempotency_key uuid,
  add column if not exists idempotency_payload jsonb;

create unique index if not exists sales_transactions_idempotency_key_idx
  on public.sales_transactions (idempotency_key)
  where idempotency_key is not null;

do $$
declare
  v_policy record;
begin
  for v_policy in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'sales_transactions'
  loop
    execute format('drop policy if exists %I on public.sales_transactions', v_policy.policyname);
  end loop;
end;
$$;

alter table public.sales_transactions enable row level security;

create policy sales_transactions_authenticated_read
  on public.sales_transactions
  for select
  to authenticated
  using (true);

revoke insert, update, delete on public.sales_transactions from public, anon, authenticated;
grant select on public.sales_transactions to authenticated;

drop function if exists public.fn_create_pos_transaction(text, jsonb, text, numeric, text, smallint, text, uuid);

create or replace function public.fn_create_pos_transaction(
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

  insert into public.sales_transactions (
    items_json,
    method,
    total_gross_amount,
    amount_collected,
    customer_type,
    status,
    floor,
    location,
    created_by,
    idempotency_key,
    idempotency_payload
  )
  values (
    v_items,
    v_method,
    v_total,
    p_amount_collected,
    v_customer_type,
    'COMPLETED',
    p_floor,
    v_location,
    v_user_id,
    p_idempotency_key,
    v_request
  )
  returning id into v_existing_id;

  return v_existing_id;
end;
$$;

revoke all on function public.fn_create_pos_transaction(text, jsonb, text, numeric, text, smallint, text, uuid, uuid) from public;
grant execute on function public.fn_create_pos_transaction(text, jsonb, text, numeric, text, smallint, text, uuid, uuid) to authenticated;

notify pgrst, 'reload schema';
