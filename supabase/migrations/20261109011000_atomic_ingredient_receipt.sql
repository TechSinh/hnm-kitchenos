do $$
begin
  if to_regclass('public.ingredients') is null
    or to_regclass('public.inventory_batches') is null
    or to_regclass('auth.users') is null
    or to_regprocedure('public.get_user_role(uuid)') is null then
    raise exception 'Nhập kho: thiếu bảng hoặc hàm quyền nền';
  end if;
end;
$$;

create table public.ingredient_receipt_requests (
  idempotency_key uuid primary key,
  created_by uuid not null references auth.users(id) on delete restrict,
  ingredient_id uuid not null references public.ingredients(ingredient_id) on delete restrict,
  batch_id uuid not null unique references public.inventory_batches(id) on delete restrict,
  batch_code text,
  quantity numeric not null,
  expiry_date date not null,
  unit_cost numeric not null,
  received_at timestamptz not null,
  created_at timestamptz not null default now()
);
alter table public.ingredient_receipt_requests enable row level security;
revoke all on public.ingredient_receipt_requests from public, anon, authenticated;

create function public.fn_receive_ingredient_batch_v2(
  p_idempotency_key uuid,
  p_ingredient_id uuid,
  p_batch_code text,
  p_quantity numeric,
  p_expiry_date date,
  p_unit_cost numeric,
  p_received_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  actor uuid := auth.uid();
  previous public.ingredient_receipt_requests%rowtype;
  ingredient public.ingredients%rowtype;
  code text := nullif(btrim(p_batch_code), '');
  batch_id uuid;
begin
  if actor is null or coalesce(public.get_user_role(actor), '') not in ('ADMIN', 'CHEF', 'WAREHOUSE') then
    raise exception 'Không có quyền nhập kho nguyên liệu';
  end if;
  if p_idempotency_key is null or p_ingredient_id is null or p_quantity is null
    or p_quantity <= 0 or p_quantity >= 1000000000000 or trunc(p_quantity, 3) <> p_quantity
    or p_expiry_date is null or p_unit_cost is null or p_unit_cost < 0
    or p_unit_cost >= 1000000000000 or trunc(p_unit_cost, 2) <> p_unit_cost
    or p_received_at is null or not isfinite(p_received_at) or not isfinite(p_expiry_date)
    or length(code) > 50 then
    raise exception 'Thông tin nhập kho không hợp lệ';
  end if;
  perform pg_advisory_xact_lock(74, hashtext(p_idempotency_key::text));
  select * into previous from public.ingredient_receipt_requests where idempotency_key = p_idempotency_key;
  if found then
    if previous.created_by is distinct from actor
      or previous.ingredient_id is distinct from p_ingredient_id
      or previous.batch_code is distinct from code
      or previous.quantity is distinct from p_quantity
      or previous.expiry_date is distinct from p_expiry_date
      or previous.unit_cost is distinct from p_unit_cost
      or previous.received_at is distinct from p_received_at then
      raise exception 'Khóa chống trùng đã được dùng cho lần nhập khác';
    end if;
    return previous.batch_id;
  end if;
  if p_expiry_date < current_date then
    raise exception 'Không thể nhập lô đã hết hạn';
  end if;

  select * into ingredient from public.ingredients where ingredient_id = p_ingredient_id for update;
  if not found or nullif(btrim(ingredient.item_name), '') is null
    or nullif(btrim(ingredient.unit), '') is null or ingredient.stock_quantity is null then
    raise exception 'Nguyên liệu không tồn tại hoặc thiếu tên, đơn vị, tồn kho hợp lệ';
  end if;
  insert into public.inventory_batches (
    name, batch_code, warehouse, ingredient_id, qty, unit, cost, expiry_date, unit_cost, received_at
  ) values (
    ingredient.item_name, coalesce(code, 'LOT-' || p_idempotency_key::text), 'Hầm B1',
    p_ingredient_id, p_quantity, ingredient.unit, p_unit_cost, p_expiry_date, p_unit_cost, p_received_at
  ) returning id into batch_id;

  update public.ingredients set stock_quantity = stock_quantity + p_quantity
    where ingredient_id = p_ingredient_id;
  insert into public.ingredient_receipt_requests(
    idempotency_key, created_by, ingredient_id, batch_id, batch_code, quantity, expiry_date, unit_cost, received_at
  ) values (p_idempotency_key, actor, p_ingredient_id, batch_id, code, p_quantity, p_expiry_date, p_unit_cost, p_received_at);
  return batch_id;
end;
$$;
revoke all on function public.fn_receive_ingredient_batch_v2(uuid, uuid, text, numeric, date, numeric, timestamptz) from public, anon;
grant execute on function public.fn_receive_ingredient_batch_v2(uuid, uuid, text, numeric, date, numeric, timestamptz) to authenticated;
notify pgrst, 'reload schema';