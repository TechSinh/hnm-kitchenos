do $$
declare
  missing_columns text;
begin
  if to_regclass('public.dishes') is null
     or to_regclass('public.ingredients') is null
     or to_regclass('auth.users') is null
     or to_regprocedure('public.get_user_role(uuid)') is null then
    raise exception 'BOM: thiếu bảng hoặc hàm quyền nền';
  end if;
  select string_agg(format('%s.%s (%s)', expected.table_name, expected.column_name, expected.udt_name), ', ')
    into missing_columns
  from (values
    ('dishes', 'id', 'uuid'),
    ('ingredients', 'ingredient_id', 'uuid')
  ) as expected(table_name, column_name, udt_name)
  left join information_schema.columns actual
    on actual.table_schema = 'public'
   and actual.table_name = expected.table_name
   and actual.column_name = expected.column_name
   and actual.udt_name = expected.udt_name
  where actual.column_name is null;
  if missing_columns is not null then
    raise exception 'BOM: schema không tương thích: %', missing_columns;
  end if;
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'ingredients'
      and column_name = 'unit' and udt_name in ('text', 'varchar')
  ) then
    raise exception 'BOM: thiếu đơn vị nguyên liệu kiểu text/varchar';
  end if;
end;
$$;

create table public.dish_bom_versions (
  id uuid primary key default gen_random_uuid(),
  dish_id uuid not null references public.dishes(id) on delete restrict,
  version integer not null check (version > 0),
  status text not null default 'DRAFT' check (status in ('DRAFT', 'APPROVED', 'SUPERSEDED')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  approved_by uuid references auth.users(id) on delete restrict,
  approved_at timestamptz,
  create_key uuid not null unique,
  create_payload jsonb not null,
  approval_key uuid unique,
  unique (dish_id, version),
  check ((status = 'DRAFT' and approved_by is null and approved_at is null and approval_key is null)
    or (status in ('APPROVED', 'SUPERSEDED') and approved_by is not null and approved_at is not null and approval_key is not null))
);

create unique index dish_bom_one_approved_per_dish
  on public.dish_bom_versions(dish_id) where status = 'APPROVED';

create table public.dish_bom_items (
  bom_version_id uuid not null references public.dish_bom_versions(id) on delete restrict,
  ingredient_id uuid not null references public.ingredients(ingredient_id) on delete restrict,
  quantity_per_serving numeric(18,6) not null check (quantity_per_serving > 0),
  unit text not null check (btrim(unit) <> ''),
  waste_percent numeric(18,6) not null check (waste_percent >= 0),
  primary key (bom_version_id, ingredient_id)
);

alter table public.dish_bom_versions enable row level security;
alter table public.dish_bom_items enable row level security;
create policy dish_bom_versions_read on public.dish_bom_versions for select to authenticated using (true);
create policy dish_bom_items_read on public.dish_bom_items for select to authenticated using (true);
revoke all on public.dish_bom_versions, public.dish_bom_items from public, anon, authenticated;
grant select on public.dish_bom_versions, public.dish_bom_items to authenticated;

create function public.fn_create_dish_bom(
  p_dish_id uuid, p_items jsonb, p_idempotency_key uuid
)
returns uuid
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  actor uuid := auth.uid();
  existing public.dish_bom_versions%rowtype;
  item jsonb;
  ingredient uuid;
  item_unit text;
  stock_unit text;
  qty numeric;
  waste numeric;
  new_id uuid;
  next_version integer;
begin
  if actor is null or coalesce(public.get_user_role(actor), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền tạo BOM';
  end if;
  if p_idempotency_key is null or p_dish_id is null
     or jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'Thông tin BOM không hợp lệ';
  end if;
  if jsonb_array_length(p_items) = 0 then
    raise exception 'BOM phải có ít nhất một nguyên liệu';
  end if;
  perform pg_advisory_xact_lock(71, hashtext(p_idempotency_key::text));
  select * into existing from public.dish_bom_versions where create_key = p_idempotency_key;
  if found then
    if existing.created_by is distinct from actor or existing.dish_id is distinct from p_dish_id
       or existing.create_payload is distinct from p_items then
      raise exception 'Idempotency key đã được dùng cho BOM khác';
    end if;
    return existing.id;
  end if;

  perform 1 from public.dishes where id = p_dish_id for update;
  if not found then raise exception 'Món ăn không tồn tại'; end if;
  select coalesce(max(version), 0) + 1 into next_version
    from public.dish_bom_versions where dish_id = p_dish_id;
  insert into public.dish_bom_versions(dish_id, version, created_by, create_key, create_payload)
    values (p_dish_id, next_version, actor, p_idempotency_key, p_items) returning id into new_id;

  for item in select value from jsonb_array_elements(p_items) order by value->>'ingredient_id' loop
    if jsonb_typeof(item) is distinct from 'object'
       or jsonb_typeof(item->'ingredient_id') is distinct from 'string'
       or jsonb_typeof(item->'unit') is distinct from 'string'
       or jsonb_typeof(item->'quantity_per_serving') is distinct from 'number'
       or jsonb_typeof(item->'waste_percent') is distinct from 'number' then
      raise exception 'Dòng BOM phải có nguyên liệu, đơn vị, định lượng và tỷ lệ hao hụt hợp lệ';
    end if;
    begin
      ingredient := (item->>'ingredient_id')::uuid;
    exception when others then
      raise exception 'Mã nguyên liệu không phải định dạng UUID hợp lệ';
    end;
    item_unit := nullif(btrim(item->>'unit'), '');
    qty := (item->>'quantity_per_serving')::numeric;
    waste := (item->>'waste_percent')::numeric;
    if ingredient is null or item_unit is null or qty <= 0 or waste < 0
       or qty >= 1000000000000 or waste >= 1000000000000
       or trunc(qty, 6) <> qty or trunc(waste, 6) <> waste then
      raise exception 'Định lượng hoặc tỷ lệ hao hụt không hợp lệ (tối đa 6 chữ số thập phân)';
    end if;
    select unit into stock_unit from public.ingredients where ingredient_id = ingredient for share;
    if not found then raise exception 'Nguyên liệu % không tồn tại', ingredient; end if;
    if stock_unit is distinct from item_unit then
      raise exception 'Đơn vị BOM của % phải khớp đơn vị kho %', ingredient, stock_unit;
    end if;
    if exists (select 1 from public.dish_bom_items where bom_version_id = new_id and ingredient_id = ingredient) then
      raise exception 'Nguyên liệu % bị trùng trong BOM', ingredient;
    end if;
    insert into public.dish_bom_items(bom_version_id, ingredient_id, quantity_per_serving, unit, waste_percent)
      values (new_id, ingredient, qty, item_unit, waste);
  end loop;
  return new_id;
end;
$$;

create function public.fn_approve_dish_bom(p_bom_id uuid, p_idempotency_key uuid)
returns uuid
language plpgsql security definer
set search_path = public, pg_temp
as $$
declare
  actor uuid := auth.uid();
  bom public.dish_bom_versions%rowtype;
  existing public.dish_bom_versions%rowtype;
  ingredient record;
begin
  if actor is null or coalesce(public.get_user_role(actor), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền duyệt BOM';
  end if;
  if p_bom_id is null or p_idempotency_key is null then
    raise exception 'Thông tin duyệt BOM không hợp lệ';
  end if;
  perform pg_advisory_xact_lock(72, hashtext(p_idempotency_key::text));
  select * into existing from public.dish_bom_versions where approval_key = p_idempotency_key;
  if found then
    if existing.id is distinct from p_bom_id or existing.approved_by is distinct from actor then
      raise exception 'Idempotency key đã được dùng cho lần duyệt khác';
    end if;
    return existing.id;
  end if;
  select * into bom from public.dish_bom_versions where id = p_bom_id;
  if not found then raise exception 'BOM không tồn tại'; end if;
  perform 1 from public.dishes where id = bom.dish_id for update;
  select * into bom from public.dish_bom_versions where id = p_bom_id for update;
  if bom.status <> 'DRAFT' then raise exception 'Chỉ được duyệt BOM nháp'; end if;
  if exists (select 1 from public.dish_bom_versions
             where dish_id = bom.dish_id and status = 'APPROVED' and version >= bom.version) then
    raise exception 'Không thể duyệt phiên bản cũ hơn phiên bản hiện hành';
  end if;
  if not exists (select 1 from public.dish_bom_items where bom_version_id = bom.id) then
    raise exception 'BOM không có nguyên liệu';
  end if;
  for ingredient in
    select i.ingredient_id, i.unit as bom_unit, g.unit as stock_unit
      from public.dish_bom_items i join public.ingredients g on g.ingredient_id = i.ingredient_id
     where i.bom_version_id = bom.id order by i.ingredient_id for share of g
  loop
    if ingredient.bom_unit is distinct from ingredient.stock_unit then
      raise exception 'Đơn vị kho đã thay đổi cho nguyên liệu %', ingredient.ingredient_id;
    end if;
  end loop;
  update public.dish_bom_versions set status = 'SUPERSEDED'
    where dish_id = bom.dish_id and status = 'APPROVED';
  update public.dish_bom_versions
    set status = 'APPROVED', approved_by = actor, approved_at = now(), approval_key = p_idempotency_key
    where id = bom.id;
  return bom.id;
end;
$$;

revoke all on function public.fn_create_dish_bom(uuid, jsonb, uuid) from public, anon;
revoke all on function public.fn_approve_dish_bom(uuid, uuid) from public, anon;
grant execute on function public.fn_create_dish_bom(uuid, jsonb, uuid) to authenticated;
grant execute on function public.fn_approve_dish_bom(uuid, uuid) to authenticated;

notify pgrst, 'reload schema';