-- T-0175 (phương án 1, anh Sinh chọn 2026-12-16): xuất kho mẻ bệnh lý đọc BOM duyệt ở hệ hnm_* (nơi Excel và /dishes-bom ghi)
-- và trừ tồn qua hàm FEFO đã có test (fn_issue_ingredient_batch) thay vì hệ dishes/ingredients (mã uuid, luôn trống).
-- Không đổi kiểu cột. Chỉ gỡ khoá ngoại therapeutic_bom_exports.bom_version_id -> dish_bom_versions (giờ trỏ hnm_bom_versions.id).
-- shortcut: kho xuất mẻ bệnh lý cố định 'B1' (mặc định chờ anh xác nhận ở docs/CHO_ANH.md), sửa hằng v_warehouse khi anh chốt tên kho.
-- shortcut: Kg trong kho, BOM nhập Excel lưu gram: đổi g -> kg; đơn vị khác phải trùng tên (không phân biệt hoa thường), không thì từ chối.

-- 1. Phần lõi xuất FEFO (không cổng vai) để hàm bệnh lý (vai CHEF/QA) dùng lại; hàm công khai giữ nguyên cổng vai.
create or replace function public.fn_issue_ingredient_batch_core(
  p_idempotency_key uuid, p_export_code character varying, p_export_date date, p_export_type character varying,
  p_notes text, p_warehouse character varying, p_items jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_issue_id   uuid;
  v_existing   jsonb;
  v_item       record;
  v_batch      record;
  v_remaining  numeric;
  v_take       numeric;
  v_total      numeric := 0;
  v_unit_cost  numeric;
  v_batch_cost numeric;
  v_code       varchar;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'p_items phải là mảng JSON không rỗng';
  end if;
  if p_warehouse is null or trim(p_warehouse) = '' then
    raise exception 'p_warehouse không được để trống (cột hnm_stock_issues.warehouse là NOT NULL)';
  end if;

  v_code := nullif(trim(coalesce(p_export_code, '')), '');
  if v_code is null then
    v_code := 'PX-' || to_char(now(), 'YYYYMMDDHH24MISS');
  end if;

  if p_idempotency_key is not null then
    select to_jsonb(si) into v_existing
      from public.hnm_stock_issues si where si.idempotency_key = p_idempotency_key limit 1;
    if v_existing is not null then
      return jsonb_build_object(
        'success', true, 'idempotent', true,
        'issue_id', (v_existing->>'id')::uuid,
        'export_code', v_existing->>'export_code',
        'total_amount', (v_existing->>'total_amount')::numeric
      );
    end if;
  end if;

  insert into public.hnm_stock_issues
    (export_code, export_date, export_type, warehouse, notes, total_amount, idempotency_key, created_by)
  values
    (v_code, coalesce(p_export_date, current_date), p_export_type, p_warehouse, p_notes, 0, p_idempotency_key, auth.uid())
  returning id into v_issue_id;

  for v_item in
    select (elem->>'ingredient_id')::varchar as ingredient_id, (elem->>'quantity')::numeric as quantity
      from jsonb_array_elements(p_items) as elem
  loop
    if v_item.ingredient_id is null or trim(v_item.ingredient_id) = '' then
      raise exception 'ingredient_id không hợp lệ';
    end if;
    if v_item.quantity is null or v_item.quantity <= 0 then
      raise exception 'Số lượng xuất không hợp lệ cho %: %', v_item.ingredient_id, v_item.quantity;
    end if;

    select coalesce(standard_price, 0) into v_unit_cost
      from public.hnm_ingredients where ingredient_id = v_item.ingredient_id;
    if not found then
      raise exception 'Nguyên liệu không tồn tại: %', v_item.ingredient_id;
    end if;

    v_remaining := v_item.quantity;
    for v_batch in
      select id, qty, expiry_date, created_at, unit_cost
        from public.hnm_inventory_batches
       where ingredient_id = v_item.ingredient_id and qty > 0 and warehouse = p_warehouse
       order by expiry_date asc nulls last, created_at asc
       for update
    loop
      exit when v_remaining <= 0;
      v_take := least(v_remaining, v_batch.qty);
      continue when v_take <= 0;
      v_batch_cost := coalesce(v_batch.unit_cost, v_unit_cost);
      update public.hnm_inventory_batches set qty = qty - v_take where id = v_batch.id;
      insert into public.hnm_stock_issue_items (issue_id, ingredient_id, batch_id, quantity, unit_cost, total_cost)
        values (v_issue_id, v_item.ingredient_id, v_batch.id, v_take, v_batch_cost, v_take * v_batch_cost);
      v_remaining := v_remaining - v_take;
      v_total := v_total + (v_take * v_batch_cost);
    end loop;

    if v_remaining > 0 then
      raise exception 'Không đủ tồn kho cho %: thiếu % (kho: %)', v_item.ingredient_id, v_remaining, p_warehouse;
    end if;
    update public.hnm_ingredients set stock_quantity = coalesce(stock_quantity, 0) - v_item.quantity
     where ingredient_id = v_item.ingredient_id;
  end loop;

  update public.hnm_stock_issues set total_amount = v_total where id = v_issue_id;
  return jsonb_build_object(
    'success', true, 'issue_id', v_issue_id, 'export_code', v_code, 'total_amount', v_total,
    'line_count', (select count(*) from public.hnm_stock_issue_items where issue_id = v_issue_id)
  );
end;
$$;
revoke all on function public.fn_issue_ingredient_batch_core(uuid, character varying, date, character varying, text, character varying, jsonb) from public, anon, authenticated;

create or replace function public.fn_issue_ingredient_batch(
  p_idempotency_key uuid, p_export_code character varying, p_export_date date, p_export_type character varying,
  p_notes text, p_warehouse character varying, p_items jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.has_any_role('{ADMIN,"QUẢN TRỊ VIÊN",MANAGER,CHUTICH,KHO,WAREHOUSE,FINANCE,KETOAN,ACCOUNTANT,CASHIER}'::text[]) then
    raise exception 'Không đủ quyền' using errcode = '42501';
  end if;
  return public.fn_issue_ingredient_batch_core(p_idempotency_key, p_export_code, p_export_date, p_export_type, p_notes, p_warehouse, p_items);
end;
$$;

-- 2. therapeutic_bom_exports.bom_version_id giờ là hnm_bom_versions.id: gỡ khoá ngoại cũ trỏ dish_bom_versions.
do $m$
declare c text;
begin
  for c in select conname from pg_constraint
            where conrelid = to_regclass('public.therapeutic_bom_exports') and contype = 'f'
              and confrelid = to_regclass('public.dish_bom_versions')
  loop
    execute format('alter table public.therapeutic_bom_exports drop constraint %I', c);
  end loop;
end $m$;

-- 3. Bắt đầu mẻ (PREPARING): BOM duyệt + tồn đọc ở hnm_*. Giữ nguyên cổng vai, chống trùng, đóng gói, trạng thái.
create or replace function public.fn_update_therapeutic_order_status(
  p_batch_id uuid, p_order_ids uuid[], p_target_status text, p_idempotency_key uuid
) returns uuid[]
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  actor uuid := auth.uid();
  v_warehouse constant text := 'B1';
  batch public.production_batches%rowtype;
  v_hnm_dish text;
  v_bom_id uuid;
  ingredient record;
  orders uuid[];
  result uuid[];
  items jsonb := '[]'::jsonb;
  amount numeric;
  issued jsonb;
  export_id uuid;
begin
  if not public.has_any_role('{ADMIN,"QUẢN TRỊ VIÊN",MANAGER,CHUTICH,KHO,WAREHOUSE,BEP,CHEF,QA}'::text[]) then
    raise exception 'Không đủ quyền' using errcode = '42501';
  end if;
  if actor is null or coalesce(public.get_user_role(actor), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền cập nhật trạng thái y lệnh';
  end if;
  if p_batch_id is null or p_idempotency_key is null
    or coalesce(cardinality(p_order_ids), 0) = 0
    or p_target_status is null or p_target_status not in ('PREPARING', 'PACKAGED') then
    raise exception 'Mẻ, y lệnh, trạng thái và khóa chống trùng không hợp lệ';
  end if;
  select array_agg(id order by id) into orders from (select distinct unnest(p_order_ids) as id) selected;
  if cardinality(orders) <> cardinality(p_order_ids) or array_position(orders, null) is not null then
    raise exception 'Danh sách y lệnh có mã trùng hoặc không hợp lệ';
  end if;

  perform pg_advisory_xact_lock(6, hashtext(p_idempotency_key::text));
  if exists (select 1 from public.therapeutic_status_requests where idempotency_key = p_idempotency_key) then
    if p_target_status = 'PREPARING' and not exists (
      select 1 from public.therapeutic_bom_exports where status_request_key = p_idempotency_key
    ) then
      raise exception 'Yêu cầu bắt đầu trước khi liên thông kho cần được đối soát thủ công';
    end if;
    return public.fn_update_therapeutic_order_status_without_export(
      p_batch_id, orders, p_target_status, p_idempotency_key
    );
  end if;

  select * into batch from public.production_batches
    where batch_id = p_batch_id and therapeutic_recipe_id is not null for update;
  if not found then
    raise exception 'Không tìm thấy mẻ lâm sàng có công thức khớp chính xác';
  end if;
  if p_target_status = 'PACKAGED' then
    if exists (
      select 1 from unnest(orders) id
      where not exists (
        select 1 from public.therapeutic_bom_exports e
        where e.batch_id = p_batch_id and id = any(e.order_ids)
      )
    ) then
      raise exception 'Y lệnh chưa có phiếu xuất BOM; cần đối soát trước khi đóng gói';
    end if;
    return public.fn_update_therapeutic_order_status_without_export(
      p_batch_id, orders, p_target_status, p_idempotency_key
    );
  end if;
  if (select count(*) from public.hnm_therapeutic_orders o
      where o.id = any(orders) and o.production_batch_id = p_batch_id
        and upper(coalesce(o.status, '')) = 'PENDING') <> cardinality(orders) then
    raise exception 'Các y lệnh không thuộc đúng mẻ hoặc không ở trạng thái chờ';
  end if;

  -- món bệnh lý (dishes.id) -> món gốc hnm_dishes.id (dishes.dish_id)
  select d.dish_id::text into v_hnm_dish from public.dishes d where d.id = batch.therapeutic_recipe_id for update;
  if v_hnm_dish is null then
    raise exception 'Món ăn chưa gắn với món gốc hnm_dishes';
  end if;
  select v.id into v_bom_id from public.hnm_bom_versions v
    where v.dish_id = v_hnm_dish and v.status = 'APPROVED'
    order by v.version desc limit 1 for update;
  if v_bom_id is null then
    raise exception 'Món ăn chưa có BOM được duyệt';
  end if;

  for ingredient in
    select i.ingredient_id::text as ingredient_id, lower(btrim(i.unit)) as bom_unit, lower(btrim(g.unit)) as stock_unit,
           i.quantity_per_serving, coalesce(i.waste_percent, 0) as waste_percent
      from public.hnm_dish_bom i join public.hnm_ingredients g on g.ingredient_id = i.ingredient_id::text
     where i.bom_version_id = v_bom_id order by i.ingredient_id
  loop
    amount := cardinality(orders) * ingredient.quantity_per_serving * (1 + ingredient.waste_percent / 100);
    if ingredient.bom_unit = 'g' and ingredient.stock_unit = 'kg' then
      amount := amount / 1000;
    elsif ingredient.bom_unit is distinct from ingredient.stock_unit then
      raise exception 'Đơn vị BOM % không khớp đơn vị kho % của nguyên liệu %', ingredient.bom_unit, ingredient.stock_unit, ingredient.ingredient_id;
    end if;
    amount := round(amount, 3);
    if amount <= 0 then
      raise exception 'Định lượng nguyên liệu % sau làm tròn phải lớn hơn 0', ingredient.ingredient_id;
    end if;
    items := items || jsonb_build_array(jsonb_build_object('ingredient_id', ingredient.ingredient_id, 'quantity', amount));
  end loop;
  if jsonb_array_length(items) = 0 then
    raise exception 'BOM được duyệt không có nguyên liệu';
  end if;
  issued := public.fn_issue_ingredient_batch_core(
    p_idempotency_key, 'B1-' || p_idempotency_key::text, current_date,
    'INTERNAL_B1', 'Xuất nguyên liệu cho mẻ lâm sàng ' || p_batch_id::text,
    v_warehouse, items
  );
  export_id := (issued->>'issue_id')::uuid;
  result := public.fn_update_therapeutic_order_status_without_export(
    p_batch_id, orders, p_target_status, p_idempotency_key
  );
  insert into public.therapeutic_bom_exports(status_request_key, batch_id, bom_version_id, export_id, order_ids, servings, items)
    values (p_idempotency_key, p_batch_id, v_bom_id, export_id, orders, cardinality(orders), items);
  return result;
end;
$$;
