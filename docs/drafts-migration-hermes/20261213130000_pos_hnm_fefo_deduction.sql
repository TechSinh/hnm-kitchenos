-- NHÁP — CHƯA APPLY, CHƯA PHẢI MIGRATION. Chỉ dùng rà soát + test PGlite (supabase/tests/pos-hnm-deduction-pglite.mjs).
-- Muốn thành migration: người dùng duyệt, rồi chuyển vào supabase/migrations/ (timestamp phải lớn hơn file mới nhất).
--
-- POS trừ kho theo BOM trên SỔ CHÍNH hnm_* (T-0017), thay cho hai nháp cũ 20261211130000/140000
-- (hai nháp đó trừ trên bộ dự phòng ingredients/inventory_batches và raise khi món chưa có BOM).
--
-- Quy tắc then chốt: KHÔNG BAO GIỜ chặn đơn đã thu tiền vì chuyện kho.
--   * Món DISH chưa có BOM APPROVED  -> bán bình thường, ghi pos_stock_deductions.status = 'NO_BOM'.
--   * Thiếu tồn / lỗi trừ kho        -> bán bình thường, rollback phần trừ dở, ghi status = 'SHORTAGE' + lý do.
--   * Trừ được                        -> status = 'APPLIED', có phiếu xuất hnm_stock_issues (export_type 'POS_SALE').
--   * Catalog MENU (FB/RT/MD)         -> chưa trừ kho (hnm_menu_items không có liên kết tồn). Ngoài phạm vi nháp này.
-- Chống trùng: fn_create_pos_transaction trả sớm khi idempotency_key đã có (không trừ lần hai);
-- phiếu xuất dùng chính idempotency_key (uq_issue_idem) và pos_stock_deductions khóa theo transaction_id.
-- Khóa nguyên liệu theo thứ tự mã để tránh deadlock khi nhiều đơn chạy song song.

-- 1) Bảng đối soát (RLS bật + policy đọc cho vai trò quản lý/kho/kế toán; ghi chỉ qua hàm security definer)
create table if not exists public.pos_stock_deductions (
  transaction_id uuid primary key references public.sales_transactions(id) on delete restrict,
  status text not null check (status in ('APPLIED', 'NO_BOM', 'SHORTAGE', 'NOT_APPLICABLE')),
  issue_id uuid references public.hnm_stock_issues(id) on delete restrict,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.pos_stock_deductions enable row level security;
revoke all on public.pos_stock_deductions from public, anon, authenticated;
grant select on public.pos_stock_deductions to authenticated;

drop policy if exists pos_stock_deductions_read on public.pos_stock_deductions;
create policy pos_stock_deductions_read on public.pos_stock_deductions
  for select to authenticated
  using (public.has_any_role(array['ADMIN', 'MANAGER', 'FINANCE', 'KETOAN', 'KHO']));

-- 2) Hàm nội bộ: trừ FEFO trên hnm_inventory_batches. KHÔNG grant cho ai; chỉ fn_create_pos_transaction (security definer) gọi.
--    p_needed: { "<hnm_ingredients.id uuid>": số lượng cần }. p_no_bom: mảng item_id món chưa có BOM.
create or replace function public.fn_pos_deduct_stock_hnm(
  p_transaction_id uuid,
  p_idempotency_key uuid,
  p_needed jsonb,
  p_no_bom jsonb
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_line record;
  v_batch record;
  v_issue_id uuid;
  v_remaining numeric;
  v_take numeric;
  v_batch_cost numeric;
  v_total numeric := 0;
  v_expected integer;
  v_done integer := 0;
  v_status text;
  v_detail jsonb := jsonb_build_object('no_bom_items', coalesce(p_no_bom, '[]'::jsonb));
begin
  if p_needed is null or p_needed = '{}'::jsonb then
    insert into public.pos_stock_deductions (transaction_id, status, detail)
    values (
      p_transaction_id,
      case when coalesce(p_no_bom, '[]'::jsonb) <> '[]'::jsonb then 'NO_BOM' else 'NOT_APPLICABLE' end,
      v_detail
    )
    on conflict (transaction_id) do nothing;
    return;
  end if;

  -- Khối con: mọi thay đổi kho trong khối này bị rollback nếu có lỗi, đơn bán KHÔNG bị ảnh hưởng.
  begin
    insert into public.hnm_stock_issues
      (export_code, export_date, export_type, warehouse, notes, total_amount, idempotency_key, created_by)
    values
      ('POS-' || p_idempotency_key::text, current_date, 'POS_SALE', 'POS',
       'POS sale via fn_create_pos_transaction (idempotency ' || p_idempotency_key::text || ')',
       0, p_idempotency_key, auth.uid())
    returning id into v_issue_id;

    select count(*) into v_expected from jsonb_each_text(p_needed) where value::numeric > 0;

    for v_line in
      select h.ingredient_id as code, h.standard_price, n.need
        from (
          -- làm tròn LÊN 2 chữ số thập phân: cột qty/stock_quantity của hnm_* chỉ giữ 2 chữ số, tránh lệch sổ
          select key::uuid as ing_uuid, ceil(value::numeric * 100) / 100 as need
            from jsonb_each_text(p_needed)
        ) n
        join public.hnm_ingredients h on h.id = n.ing_uuid
       where n.need > 0
       order by h.ingredient_id
    loop
      v_remaining := v_line.need;

      for v_batch in
        select b.id, b.qty, b.unit_cost
          from public.hnm_inventory_batches b
         where b.ingredient_id = v_line.code
           and b.qty > 0
           and (b.expiry_date is null or b.expiry_date >= current_date)
         order by b.expiry_date asc nulls last, b.created_at asc, b.id asc
         for update
      loop
        exit when v_remaining <= 0;
        v_take := least(v_remaining, v_batch.qty);
        continue when v_take <= 0;
        v_batch_cost := coalesce(v_batch.unit_cost, v_line.standard_price, 0);

        update public.hnm_inventory_batches set qty = qty - v_take where id = v_batch.id;

        insert into public.hnm_stock_issue_items (issue_id, ingredient_id, batch_id, quantity, unit_cost, total_cost)
        values (v_issue_id, v_line.code, v_batch.id, v_take, v_batch_cost, v_take * v_batch_cost);

        v_total := v_total + v_take * v_batch_cost;
        v_remaining := v_remaining - v_take;
      end loop;

      if v_remaining > 0 then
        raise exception 'Thiếu tồn lô khả dụng (FEFO) cho % : thiếu %', v_line.code, v_remaining;
      end if;

      -- CHECK ck_hnm_ingredients_stock_nonneg làm lỗi (và rollback khối này) nếu tồn tổng không đủ
      update public.hnm_ingredients
         set stock_quantity = coalesce(stock_quantity, 0) - v_line.need, updated_at = now()
       where ingredient_id = v_line.code;
      v_done := v_done + 1;
    end loop;

    -- BOM trỏ tới nguyên liệu không có trong hnm_ingredients: không được coi là trừ thành công
    if v_done <> v_expected then
      raise exception 'BOM có % nguyên liệu không khớp hnm_ingredients.id (đã trừ %/%)', v_expected - v_done, v_done, v_expected;
    end if;

    update public.hnm_stock_issues set total_amount = v_total where id = v_issue_id;
    v_status := 'APPLIED';
    v_detail := v_detail || jsonb_build_object('total_cost', v_total);
  exception when others then
    v_issue_id := null;
    v_status := 'SHORTAGE';
    v_detail := v_detail || jsonb_build_object('error', sqlerrm);
  end;

  insert into public.pos_stock_deductions (transaction_id, status, issue_id, detail)
  values (p_transaction_id, v_status, v_issue_id, v_detail)
  on conflict (transaction_id) do nothing;
end;
$$;

revoke all on function public.fn_pos_deduct_stock_hnm(uuid, uuid, jsonb, jsonb) from public, anon, authenticated;

-- 3) fn_create_pos_transaction: GIỮ NGUYÊN bản production (đã đối chiếu pg_get_functiondef 2026-12-13),
--    chỉ thêm gom nhu cầu BOM ở nhánh DISH và gọi fn_pos_deduct_stock_hnm sau khi ghi đơn.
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
  v_bom_version_id uuid;
  v_bom_item record;
  v_needed jsonb := '{}'::jsonb;
  v_no_bom jsonb := '[]'::jsonb;
  v_cur numeric;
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

      -- Gom nhu cầu nguyên liệu theo BOM đã duyệt mới nhất. Không có BOM thì chỉ ghi nhận, KHÔNG chặn đơn.
      v_bom_version_id := null;
      select id into v_bom_version_id
        from public.dish_bom_versions
       where dish_id = v_dish.id and status = 'APPROVED'
       order by version desc
       limit 1;

      if v_bom_version_id is null then
        v_no_bom := v_no_bom || to_jsonb(v_item_id);
      else
        for v_bom_item in
          select ingredient_id, quantity_per_serving, waste_percent
            from public.dish_bom_items
           where bom_version_id = v_bom_version_id
        loop
          v_cur := coalesce((v_needed ->> v_bom_item.ingredient_id::text)::numeric, 0);
          v_needed := jsonb_set(
            v_needed,
            array[v_bom_item.ingredient_id::text],
            to_jsonb(v_cur + v_quantity * v_bom_item.quantity_per_serving
                     * (1 + coalesce(v_bom_item.waste_percent, 0) / 100)),
            true
          );
        end loop;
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

  if p_catalog_source = 'DISH' then
    perform public.fn_pos_deduct_stock_hnm(v_existing_id, p_idempotency_key, v_needed, v_no_bom);
  end if;

  return v_existing_id;
end;
$$;

-- Giữ đúng quyền production hiện tại: anon không gọi được, authenticated gọi được.
revoke all on function public.fn_create_pos_transaction(text, jsonb, text, numeric, text, smallint, text, uuid, uuid) from public, anon;
grant execute on function public.fn_create_pos_transaction(text, jsonb, text, numeric, text, smallint, text, uuid, uuid) to authenticated;

notify pgrst, 'reload schema';
