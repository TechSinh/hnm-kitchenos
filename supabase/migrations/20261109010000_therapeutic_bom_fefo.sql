do $$
declare
  routine record;
  checked_table text;
  role_name text;
begin
  foreach checked_table in array array['ingredients', 'inventory_batches', 'stock_exports'] loop
    foreach role_name in array array['anon', 'authenticated'] loop
      if has_table_privilege(role_name, format('public.%I', checked_table), 'INSERT,UPDATE,DELETE')
        or exists (
          select 1 from information_schema.column_privileges
          where table_schema='public' and table_name=checked_table
            and grantee in ('PUBLIC', role_name) and privilege_type in ('INSERT','UPDATE')
        ) then
        raise exception 'Cần khóa quyền ghi kho trực tiếp trước khi bật xuất FEFO';
      end if;
    end loop;
  end loop;
  for routine in
    select p.oid::regprocedure as signature from pg_proc p
    join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.prokind='f'
      and p.proname in ('complete_stocktake_atomic','create_stock_export_atomic','deduct_inventory_fefo',
        'fn_create_waste_record','fn_deduct_batches_fefo','fn_insert_inventory_batch',
        'fn_process_export','fn_process_import','fn_receive_ingredient_batch','fn_receive_purchase_order',
        'fn_start_production','fn_transfer_to_wip')
  loop
    if has_function_privilege('anon', routine.signature, 'EXECUTE')
      or has_function_privilege('authenticated', routine.signature, 'EXECUTE') then
      raise exception 'Cần hợp nhất và khóa các đường ghi kho cũ trước khi bật FEFO: %', routine.signature;
    end if;
  end loop;
  if exists (
    select 1 from pg_trigger t join pg_proc p on p.oid=t.tgfoid
    where t.tgrelid in ('public.ingredients'::regclass,'public.inventory_batches'::regclass,'public.stock_exports'::regclass)
      and not t.tgisinternal and t.tgenabled <> 'D'
      and p.proname in ('fn_deduct_stock_on_sale')
  ) then
    raise exception 'Cần hợp nhất trigger trừ kho trước khi bật FEFO';
  end if;
end $$;

create table if not exists public.therapeutic_bom_exports (
  status_request_key uuid primary key references public.therapeutic_status_requests(idempotency_key) on delete restrict,
  batch_id uuid not null references public.production_batches(batch_id) on delete restrict,
  bom_version_id uuid not null references public.dish_bom_versions(id) on delete restrict,
  export_id uuid not null unique,
  order_ids uuid[] not null,
  servings integer not null check (servings > 0),
  items jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.therapeutic_bom_exports enable row level security;
revoke all on public.therapeutic_bom_exports from public, anon, authenticated;

-- Đổi tên hàm cũ an toàn nếu tồn tại
do $$
begin
  if to_regprocedure('public.fn_update_therapeutic_order_status(uuid,uuid[],text,uuid)') is not null
     and to_regprocedure('public.fn_update_therapeutic_order_status_without_export(uuid,uuid[],text,uuid)') is null then
    alter function public.fn_update_therapeutic_order_status(uuid, uuid[], text, uuid)
      rename to fn_update_therapeutic_order_status_without_export;
  end if;
end $$;

revoke all on function public.fn_update_therapeutic_order_status_without_export(uuid, uuid[], text, uuid) from public, anon, authenticated;

drop function if exists public.fn_update_therapeutic_order_status(uuid, uuid[], text, uuid);

create function public.fn_update_therapeutic_order_status(
  p_batch_id uuid, p_order_ids uuid[], p_target_status text, p_idempotency_key uuid
)
returns uuid[]
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  actor uuid := auth.uid();
  batch public.production_batches%rowtype;
  bom public.dish_bom_versions%rowtype;
  ingredient record;
  orders uuid[];
  result uuid[];
  items jsonb := '[]'::jsonb;
  amount numeric;
  export_id uuid;
begin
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

  perform 1 from public.dishes where id = batch.therapeutic_recipe_id for update;
  select * into bom from public.dish_bom_versions
    where dish_id = batch.therapeutic_recipe_id and status = 'APPROVED' for update;
  if not found then
    raise exception 'Món ăn chưa có BOM được duyệt';
  end if;

  for ingredient in
    select i.ingredient_id, i.unit as bom_unit, g.unit as stock_unit,
           i.quantity_per_serving, i.waste_percent
      from public.dish_bom_items i join public.ingredients g on g.ingredient_id = i.ingredient_id
     where i.bom_version_id = bom.id order by i.ingredient_id for update of g
  loop
    if ingredient.bom_unit is distinct from ingredient.stock_unit then
      raise exception 'Đơn vị kho đã thay đổi cho nguyên liệu %', ingredient.ingredient_id;
    end if;
    amount := cardinality(orders) * ingredient.quantity_per_serving * (1 + ingredient.waste_percent / 100);
    case lower(btrim(ingredient.stock_unit))
      when 'kg' then amount := round(amount, 3);
      when 'g' then amount := round(amount, 0);
      else raise exception 'Đơn vị % chưa được hỗ trợ làm tròn BOM', ingredient.stock_unit;
    end case;
    if amount <= 0 then
      raise exception 'Định lượng nguyên liệu % sau làm tròn phải lớn hơn 0', ingredient.ingredient_id;
    end if;
    items := items || jsonb_build_array(jsonb_build_object('ingredient_id', ingredient.ingredient_id, 'quantity', amount));
  end loop;
  if jsonb_array_length(items) = 0 then
    raise exception 'BOM được duyệt không có nguyên liệu';
  end if;
  export_id := public.fn_process_export_fefo_internal(
    p_idempotency_key, 'B1-' || p_idempotency_key::text, current_date,
    'INTERNAL_B1', 'Xuất nguyên liệu cho mẻ lâm sàng ' || p_batch_id::text,
    items, array['B1', 'Hầm B1']
  );
  result := public.fn_update_therapeutic_order_status_without_export(
    p_batch_id, orders, p_target_status, p_idempotency_key
  );
  insert into public.therapeutic_bom_exports(status_request_key, batch_id, bom_version_id, export_id, order_ids, servings, items)
    values (p_idempotency_key, p_batch_id, bom.id, export_id, orders, cardinality(orders), items);
  return result;
end;
$$;
revoke all on function public.fn_update_therapeutic_order_status(uuid, uuid[], text, uuid) from public, anon;
grant execute on function public.fn_update_therapeutic_order_status(uuid, uuid[], text, uuid) to authenticated;

create or replace function public.fn_prepare_therapeutic_orders_bom_fefo(
  p_batch_id uuid, p_order_ids uuid[], p_idempotency_key uuid
)
returns uuid[]
language sql
security definer
set search_path = public, pg_temp
as $$
  select public.fn_update_therapeutic_order_status(p_batch_id, p_order_ids, 'PREPARING', p_idempotency_key);
$$;
revoke all on function public.fn_prepare_therapeutic_orders_bom_fefo(uuid, uuid[], uuid) from public, anon;
grant execute on function public.fn_prepare_therapeutic_orders_bom_fefo(uuid, uuid[], uuid) to authenticated;

-- Đổi tên hàm bàn giao cũ an toàn nếu tồn tại
do $$
begin
  if to_regprocedure('public.fn_deliver_therapeutic_orders(uuid,uuid[],uuid)') is not null
     and to_regprocedure('public.fn_deliver_therapeutic_orders_without_export(uuid,uuid[],uuid)') is null then
    alter function public.fn_deliver_therapeutic_orders(uuid, uuid[], uuid)
      rename to fn_deliver_therapeutic_orders_without_export;
  end if;
end $$;

revoke all on function public.fn_deliver_therapeutic_orders_without_export(uuid, uuid[], uuid) from public, anon, authenticated;

drop function if exists public.fn_deliver_therapeutic_orders(uuid, uuid[], uuid);

create function public.fn_deliver_therapeutic_orders(
  p_batch_id uuid, p_order_ids uuid[], p_idempotency_key uuid
)
returns uuid[]
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền bàn giao suất ăn lâm sàng';
  end if;
  if p_batch_id is null or p_idempotency_key is null or coalesce(cardinality(p_order_ids), 0) = 0 then
    raise exception 'Mẻ, danh sách y lệnh và khóa chống trùng là bắt buộc';
  end if;
  if exists (
    select 1 from unnest(p_order_ids) id
    where not exists (
      select 1 from public.therapeutic_bom_exports e
      where e.batch_id = p_batch_id and id = any(e.order_ids)
    )
  ) then
    raise exception 'Y lệnh chưa có phiếu xuất BOM; cần đối soát trước khi bàn giao';
  end if;
  return public.fn_deliver_therapeutic_orders_without_export(p_batch_id, p_order_ids, p_idempotency_key);
end;
$$;
revoke all on function public.fn_deliver_therapeutic_orders(uuid, uuid[], uuid) from public, anon;
grant execute on function public.fn_deliver_therapeutic_orders(uuid, uuid[], uuid) to authenticated;

notify pgrst, 'reload schema';