SET check_function_bodies = false;

create table if not exists public.confidential_supplier_contracts (
  contract_id uuid primary key default gen_random_uuid(),
  supplier_id text not null,
  ingredient_id uuid not null references public.ingredients(ingredient_id) on delete restrict,
  contract_unit_price numeric(14,2) not null check (contract_unit_price >= 0),
  effective_from date not null,
  effective_to date,
  is_active boolean not null default true,
  idempotency_key text,
  created_at timestamptz not null default now(),
  check (effective_to is null or effective_to >= effective_from)
);

alter table public.confidential_supplier_contracts
  add column if not exists idempotency_key text;

create unique index if not exists confidential_supplier_contracts_idempotency_key_idx
  on public.confidential_supplier_contracts (idempotency_key)
  where idempotency_key is not null;

create index if not exists confidential_supplier_contracts_lookup_idx
  on public.confidential_supplier_contracts (supplier_id, ingredient_id, effective_from desc)
  where is_active;

alter table public.confidential_supplier_contracts enable row level security;

drop policy if exists "supplier_contract_read_authorized" on public.confidential_supplier_contracts;
create policy "supplier_contract_read_authorized"
  on public.confidential_supplier_contracts
  for select to authenticated
  using (public.get_user_role(auth.uid()) in ('ADMIN', 'WAREHOUSE'));

drop policy if exists "supplier_contract_admin_write" on public.confidential_supplier_contracts;

revoke all on public.confidential_supplier_contracts from anon, public, authenticated;
grant select on public.confidential_supplier_contracts to authenticated;

create or replace function public.fn_create_supplier_contract(
  p_supplier_id text,
  p_ingredient_id text,
  p_contract_unit_price numeric,
  p_effective_from date,
  p_effective_to date,
  p_idempotency_key text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_contract_id uuid;
  v_existing public.confidential_supplier_contracts%rowtype;
begin
  if auth.uid() is null or public.get_user_role(auth.uid()) <> 'ADMIN' then
    raise exception 'Chỉ ADMIN được tạo giá hợp đồng';
  end if;
  if nullif(trim(p_idempotency_key), '') is null then
    raise exception 'Thiếu khóa idempotency cho giá hợp đồng';
  end if;
  if nullif(trim(p_supplier_id), '') is null
    or nullif(trim(p_ingredient_id), '') is null
    or p_contract_unit_price is null
    or p_contract_unit_price < 0
    or p_effective_from is null
    or not isfinite(p_effective_from)
    or (p_effective_to is not null and not isfinite(p_effective_to))
    or (p_effective_to is not null and p_effective_to < p_effective_from) then
    raise exception 'Thông tin giá hợp đồng không hợp lệ';
  end if;
  if not exists (
    select 1 from public.suppliers s
    where s.supplier_id::text = p_supplier_id
  ) then
    raise exception 'Không tìm thấy nhà cung cấp';
  end if;

  perform pg_advisory_xact_lock(1, hashtext(p_idempotency_key));

  select *
  into v_existing
  from public.confidential_supplier_contracts
  where idempotency_key = p_idempotency_key;

  if found then
    if v_existing.supplier_id <> p_supplier_id
      or v_existing.ingredient_id <> p_ingredient_id
      or v_existing.contract_unit_price <> p_contract_unit_price
      or v_existing.effective_from <> p_effective_from
      or v_existing.effective_to is distinct from p_effective_to then
      raise exception 'Khóa idempotency đã được dùng cho thông tin hợp đồng khác';
    end if;
    return v_existing.contract_id;
  end if;

  perform pg_advisory_xact_lock(
    0,
    hashtext(jsonb_build_array(p_supplier_id, p_ingredient_id)::text)
  );

  if exists (
    select 1
    from public.confidential_supplier_contracts c
    where c.supplier_id = p_supplier_id
      and c.ingredient_id = p_ingredient_id
      and c.is_active
      and daterange(c.effective_from, c.effective_to, '[]')
        && daterange(p_effective_from, p_effective_to, '[]')
  ) then
    raise exception 'Khoảng hiệu lực bị trùng với hợp đồng đang hoạt động';
  end if;

  insert into public.confidential_supplier_contracts (
    supplier_id,
    ingredient_id,
    contract_unit_price,
    effective_from,
    effective_to,
    is_active,
    idempotency_key
  ) values (
    p_supplier_id,
    p_ingredient_id,
    p_contract_unit_price,
    p_effective_from,
    p_effective_to,
    true,
    p_idempotency_key
  )
  returning contract_id into v_contract_id;

  return v_contract_id;
end;
$$;

revoke all on function public.fn_create_supplier_contract(text, text, numeric, date, date, text) from public;
grant execute on function public.fn_create_supplier_contract(text, text, numeric, date, date, text) to authenticated;

create table if not exists public.supplier_payables (
  payable_id uuid primary key default gen_random_uuid(),
  po_id uuid not null unique,
  supplier_id text not null,
  amount numeric(14,2) not null check (amount >= 0),
  currency text not null default 'VND',
  status text not null default 'OPEN' check (status in ('OPEN', 'PARTIALLY_PAID', 'PAID', 'VOID')),
  price_check_status text not null check (
    price_check_status in ('VERIFIED', 'NO_CONTRACT', 'HISTORY_VARIANCE')
  ),
  price_check_details jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists supplier_payables_supplier_status_idx
  on public.supplier_payables (supplier_id, status, created_at desc);

alter table public.supplier_payables enable row level security;

drop policy if exists "supplier_payables_read_authorized" on public.supplier_payables;
create policy "supplier_payables_read_authorized"
  on public.supplier_payables
  for select to authenticated
  using (public.get_user_role(auth.uid()) in ('ADMIN', 'WAREHOUSE'));

revoke all on public.supplier_payables from anon, public;
grant select on public.supplier_payables to authenticated;

alter table public.inventory_batches
  add column if not exists source_po_id uuid;

create index if not exists inventory_batches_source_po_id_idx
  on public.inventory_batches (source_po_id)
  where source_po_id is not null;

DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'purchase_orders') THEN
    ALTER TABLE public.purchase_orders ADD COLUMN IF NOT EXISTS receipt_idempotency_key text;
    CREATE UNIQUE INDEX IF NOT EXISTS purchase_orders_receipt_idempotency_key_idx ON public.purchase_orders (receipt_idempotency_key) WHERE receipt_idempotency_key IS NOT NULL;
  END IF;
END $$;

create or replace function public.validate_po_supplier_contract()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_supplier_id text;
  v_order_date date;
  v_item record;
  v_contract_price numeric;
begin
  if new.status not in ('RECEIVED', 'COMPLETED_IMPORT', 'COMPLETED')
    or old.status in ('RECEIVED', 'COMPLETED_IMPORT', 'COMPLETED') then
    return new;
  end if;

  v_supplier_id := to_jsonb(new)->>'supplier_id';
  v_order_date := coalesce(nullif(to_jsonb(new)->>'order_date', '')::date, current_date);

  for v_item in
    select ingredient_id, unit_price
    from public.purchase_order_details
    where po_id = new.po_id
  loop
    select contract_unit_price
    into v_contract_price
    from public.confidential_supplier_contracts
    where supplier_id = v_supplier_id
      and ingredient_id = v_item.ingredient_id::text
      and is_active
      and effective_from <= v_order_date
      and (effective_to is null or effective_to >= v_order_date)
    order by effective_from desc, created_at desc
    limit 1;

    if v_contract_price is not null
      and abs(v_item.unit_price - v_contract_price) > 0.01 then
      raise exception 'Đơn giá PO không khớp hợp đồng đang hiệu lực cho nguyên liệu %',
        v_item.ingredient_id;
    end if;
  end loop;

  return new;
end;
$$;

DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'purchase_orders') THEN
    drop trigger if exists validate_po_supplier_contract on public.purchase_orders;
    create trigger validate_po_supplier_contract
    before update of status on public.purchase_orders
    for each row
    when (new.status in ('RECEIVED', 'COMPLETED_IMPORT', 'COMPLETED'))
    execute function public.validate_po_supplier_contract();
  END IF;
END $$;

create or replace function public.create_supplier_payable_for_received_po()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_supplier_id text;
  v_total numeric(14,2);
  v_contract_found boolean := false;
  v_history_found boolean := false;
  v_history_variance boolean := false;
  v_price_check_status text;
  v_check_details jsonb := '[]'::jsonb;
  v_item record;
  v_contract_price numeric;
  v_history_price numeric;
begin
  if new.status not in ('RECEIVED', 'COMPLETED_IMPORT', 'COMPLETED')
    or old.status in ('RECEIVED', 'COMPLETED_IMPORT', 'COMPLETED') then
    return new;
  end if;

  v_supplier_id := to_jsonb(new)->>'supplier_id';

  select coalesce(sum(qty * coalesce(unit_cost, 0)), 0)
  into v_total
  from public.inventory_batches
  where source_po_id = new.po_id;

  if v_total <= 0 then
    raise exception 'Đơn mua hàng không có chi tiết hoặc tổng giá trị không hợp lệ';
  end if;

  for v_item in
    select ingredient_id, unit_price
    from public.purchase_order_details
    where po_id = new.po_id
  loop
    select contract_unit_price
    into v_contract_price
    from public.confidential_supplier_contracts
    where supplier_id = v_supplier_id
      and ingredient_id = v_item.ingredient_id::text
      and is_active
      and effective_from <= coalesce(nullif(to_jsonb(new)->>'order_date', '')::date, current_date)
      and (effective_to is null or effective_to >= coalesce(nullif(to_jsonb(new)->>'order_date', '')::date, current_date))
    order by effective_from desc, created_at desc
    limit 1;

    if v_contract_price is not null then
      v_contract_found := true;
    end if;

    select sp.price
    into v_history_price
    from public.supplier_prices sp
    join public.ingredients i
      on i.ingredient_id::text = v_item.ingredient_id::text
    where sp.supplier_id::text = v_supplier_id
      and sp.ingredient_key in (
        v_item.ingredient_id::text,
        coalesce(to_jsonb(i)->>'ingredient_code', '')
      )
      and sp.effective_date <= coalesce(nullif(to_jsonb(new)->>'order_date', '')::date, current_date)
    order by sp.effective_date desc
    limit 1;

    if v_history_price is not null then
      v_history_found := true;
      if abs(v_item.unit_price - v_history_price) > 0.01 then
        v_history_variance := true;
      end if;
    end if;

    v_check_details := v_check_details || jsonb_build_array(jsonb_build_object(
      'ingredient_id', v_item.ingredient_id,
      'po_unit_price', v_item.unit_price,
      'contract_unit_price', v_contract_price,
      'history_unit_price', v_history_price,
      'contract_matched', v_contract_price is not null
        and abs(v_item.unit_price - v_contract_price) <= 0.01,
      'history_matched', v_history_price is not null
        and abs(v_item.unit_price - v_history_price) <= 0.01
    ));
  end loop;

  v_price_check_status := case
    when v_history_variance then 'HISTORY_VARIANCE'
    when v_contract_found then 'VERIFIED'
    when v_history_found then 'VERIFIED'
    else 'NO_CONTRACT'
  end;

  insert into public.supplier_payables (
    po_id, supplier_id, amount, price_check_status, price_check_details
  ) values (
    new.po_id, v_supplier_id, v_total, v_price_check_status, v_check_details
  )
  on conflict (po_id) do nothing;

  return new;
end;
$$;

DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'purchase_orders') THEN
    drop trigger if exists create_supplier_payable_for_received_po on public.purchase_orders;
    create trigger create_supplier_payable_for_received_po
    after update of status on public.purchase_orders
    for each row
    when (new.status in ('RECEIVED', 'COMPLETED_IMPORT', 'COMPLETED'))
    execute function public.create_supplier_payable_for_received_po();
  END IF;
END $$;

revoke all on function public.validate_po_supplier_contract() from public;
revoke all on function public.create_supplier_payable_for_received_po() from public;

drop function if exists public.fn_receive_purchase_order(uuid, jsonb);

create function public.fn_receive_purchase_order(
  p_po_id uuid,
  p_received_items jsonb,
  p_idempotency_key text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_po_id uuid;
  v_po_status text;
  v_existing_key text;
  v_item jsonb;
  v_order_item record;
  v_ingredient_id text;
  v_qty numeric;
  v_ordered_qty numeric;
  v_received_qty numeric;
  v_unit_cost numeric;
  v_batch_code text;
  v_expiry_date date;
begin
  if auth.uid() is null then
    raise exception 'Yêu cầu đăng nhập';
  end if;
  if nullif(trim(p_idempotency_key), '') is null then
    raise exception 'Thiếu khóa idempotency cho giao dịch nhận hàng';
  end if;

  select po_id, status, receipt_idempotency_key
  into v_po_id, v_po_status, v_existing_key
  from public.purchase_orders
  where po_id = p_po_id
  for update;

  if v_po_id is null then
    raise exception 'Không tìm thấy đơn mua hàng';
  end if;
  if v_po_status in ('RECEIVED', 'COMPLETED_IMPORT', 'COMPLETED')
    and v_existing_key = p_idempotency_key then
    return v_po_id;
  end if;
  if v_po_status <> 'SENT' then
    raise exception 'Đơn mua hàng không ở trạng thái chờ nhận';
  end if;

  for v_order_item in
    select ingredient_id, sum(quantity) as ordered_qty
    from public.purchase_order_details
    where po_id = v_po_id
    group by ingredient_id
  loop
    select coalesce(sum(nullif(item->>'qty', '')::numeric), 0)
    into v_received_qty
    from jsonb_array_elements(coalesce(p_received_items, '[]'::jsonb)) as item
    where item->>'ingredient_id' = v_order_item.ingredient_id;

    if abs(v_received_qty - v_order_item.ordered_qty) > 0.001 then
      raise exception 'Số lượng nhận phải khớp số lượng PO cho nguyên liệu %',
        v_order_item.ingredient_id;
    end if;
  end loop;

  for v_item in
    select value from jsonb_array_elements(coalesce(p_received_items, '[]'::jsonb))
  loop
    v_ingredient_id := v_item->>'ingredient_id';
    v_qty := nullif(v_item->>'qty', '')::numeric;
    v_batch_code := nullif(trim(v_item->>'batch_code'), '');
    v_expiry_date := nullif(v_item->>'expiry_date', '')::date;

    if v_ingredient_id is null or coalesce(v_qty, 0) <= 0 then
      raise exception 'Nguyên liệu hoặc số lượng thực nhận không hợp lệ';
    end if;
    if v_batch_code is null or v_expiry_date is null then
      raise exception 'Phải khai báo mã lô và hạn sử dụng';
    end if;
    if v_expiry_date < current_date then
      raise exception 'Không được nhập lô đã quá hạn';
    end if;
    if not exists (
      select 1 from public.purchase_order_details
      where po_id = v_po_id and ingredient_id = v_ingredient_id
    ) then
      raise exception 'Nguyên liệu không thuộc đơn mua hàng';
    end if;

    select coalesce(sum(quantity * unit_price) / nullif(sum(quantity), 0), 0)
    into v_unit_cost
    from public.purchase_order_details
    where po_id = v_po_id and ingredient_id = v_ingredient_id;

    insert into public.inventory_batches (
      batch_code, ingredient_id, qty, expiry_date, unit_cost, received_at, source_po_id
    ) values (
      v_batch_code, v_ingredient_id, v_qty, v_expiry_date, v_unit_cost, now(), v_po_id
    );

    update public.ingredients
    set stock_quantity = coalesce(stock_quantity, 0) + v_qty,
        standard_price = coalesce(v_unit_cost, standard_price),
        updated_at = now()
    where ingredient_id = v_ingredient_id;
  end loop;

  update public.purchase_orders
  set status = 'RECEIVED',
      receipt_idempotency_key = p_idempotency_key
  where po_id = v_po_id;

  return v_po_id;
end;
$$;

revoke execute on function public.fn_receive_purchase_order(uuid, jsonb, text) from public;
grant execute on function public.fn_receive_purchase_order(uuid, jsonb, text) to authenticated;

notify pgrst, 'reload schema';