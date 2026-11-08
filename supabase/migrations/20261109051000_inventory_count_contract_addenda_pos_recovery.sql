alter table public.inventory_batches
  add column if not exists warehouse text;

create table if not exists public.hnm_stocktake_sessions (
  id uuid primary key default gen_random_uuid(),
  stocktake_code text not null unique,
  warehouse text not null,
  stocktake_date date not null,
  notes text,
  status text not null default 'DRAFT' check (status in ('DRAFT')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.hnm_stocktake_lines (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.hnm_stocktake_sessions(id) on delete restrict,
  batch_id uuid not null references public.inventory_batches(id) on delete restrict,
  batch_code text,
  ingredient_id text,
  ingredient_name text,
  warehouse text,
  expiry_date date,
  unit text,
  system_qty numeric(14,3) not null check (system_qty >= 0),
  actual_qty numeric(14,3) check (actual_qty is null or actual_qty >= 0),
  counted_by uuid references auth.users(id) on delete restrict,
  counted_at timestamptz,
  unique (session_id, batch_id)
);

create index if not exists hnm_stocktake_sessions_date_idx
  on public.hnm_stocktake_sessions (stocktake_date desc, created_at desc);
create index if not exists hnm_stocktake_lines_session_idx
  on public.hnm_stocktake_lines (session_id, batch_code, batch_id);

alter table public.hnm_stocktake_sessions enable row level security;
alter table public.hnm_stocktake_lines enable row level security;
revoke all on public.hnm_stocktake_sessions, public.hnm_stocktake_lines from public, anon, authenticated;
grant select on public.hnm_stocktake_sessions, public.hnm_stocktake_lines to authenticated;

drop policy if exists hnm_stocktake_sessions_read on public.hnm_stocktake_sessions;
create policy hnm_stocktake_sessions_read on public.hnm_stocktake_sessions
  for select to authenticated
  using (auth.uid() is not null and coalesce(public.get_user_role(auth.uid()), '') in ('ADMIN', 'WAREHOUSE'));
drop policy if exists hnm_stocktake_lines_read on public.hnm_stocktake_lines;
create policy hnm_stocktake_lines_read on public.hnm_stocktake_lines
  for select to authenticated
  using (auth.uid() is not null and coalesce(public.get_user_role(auth.uid()), '') in ('ADMIN', 'WAREHOUSE'));

create or replace function public.fn_create_stocktake_draft(
  p_code text, p_date date, p_warehouse text, p_notes text default null
) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  actor uuid := auth.uid();
  session_id uuid;
  line_count integer;
begin
  if actor is null or coalesce(public.get_user_role(actor), '') not in ('ADMIN', 'WAREHOUSE') then
    raise exception 'Chỉ ADMIN hoặc PHỤ TRÁCH KHO được tạo phiếu kiểm kê nháp';
  end if;
  if nullif(btrim(p_code), '') is null or length(btrim(p_code)) > 80
    or p_date is null or not isfinite(p_date)
    or nullif(btrim(p_warehouse), '') is null or length(p_warehouse) > 120
    or (p_notes is not null and length(p_notes) > 1000) then
    raise exception 'Thông tin phiếu kiểm kê không hợp lệ';
  end if;

  perform pg_advisory_xact_lock(41, hashtext(btrim(p_code)));
  if exists (select 1 from public.hnm_stocktake_sessions where stocktake_code = btrim(p_code)) then
    raise exception 'Mã phiếu kiểm kê đã tồn tại';
  end if;

  insert into public.hnm_stocktake_sessions(stocktake_code, warehouse, stocktake_date, notes, created_by)
    values (btrim(p_code), btrim(p_warehouse), p_date, nullif(btrim(p_notes), ''), actor)
    returning id into session_id;

  insert into public.hnm_stocktake_lines(
    session_id, batch_id, batch_code, ingredient_id, ingredient_name, warehouse, expiry_date, unit, system_qty
  )
  select session_id, b.id, b.batch_code, b.ingredient_id,
    coalesce(nullif(b.name, ''), b.ingredient_id), nullif(to_jsonb(b)->>'warehouse', ''),
    b.expiry_date, b.unit, coalesce(b.qty, 0)
  from public.inventory_batches b
  where coalesce(nullif(to_jsonb(b)->>'warehouse', ''), '__UNASSIGNED__') = btrim(p_warehouse)
  order by b.expiry_date nulls last, b.batch_code, b.id;
  get diagnostics line_count = row_count;
  if line_count = 0 then raise exception 'Kho chưa có lô để kiểm kê; không tạo phiếu rỗng'; end if;
  return session_id;
end;
$$;

create or replace function public.fn_save_stocktake_counts(p_session_id uuid, p_counts jsonb)
returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  actor uuid := auth.uid();
  item jsonb;
  v_batch_id uuid;
  v_actual_qty numeric;
  seen_batch_ids uuid[] := '{}';
  saved_count integer := 0;
  session_row public.hnm_stocktake_sessions;
begin
  if actor is null or coalesce(public.get_user_role(actor), '') not in ('ADMIN', 'WAREHOUSE') then
    raise exception 'Chỉ ADMIN hoặc PHỤ TRÁCH KHO được nhập số đếm';
  end if;
  if p_session_id is null or p_counts is null or jsonb_typeof(p_counts) <> 'array'
    or jsonb_array_length(p_counts) = 0 or jsonb_array_length(p_counts) > 5000 then
    raise exception 'Danh sách số đếm không hợp lệ';
  end if;
  select * into session_row from public.hnm_stocktake_sessions where id = p_session_id for update;
  if not found or session_row.status <> 'DRAFT' then raise exception 'Không tìm thấy phiếu nháp để ghi số đếm'; end if;

  for item in select value from jsonb_array_elements(p_counts) loop
    if jsonb_typeof(item) <> 'object' or item->>'batch_id' is null
      or coalesce(item->>'actual_qty', '') !~ '^[0-9]+([.][0-9]{1,3})?$' then
      raise exception 'Số đếm phải là số không âm, tối đa 3 chữ số thập phân';
    end if;
    begin
      v_batch_id := (item->>'batch_id')::uuid;
      v_actual_qty := (item->>'actual_qty')::numeric;
    exception when others then
      raise exception 'Mã lô hoặc số đếm không hợp lệ';
    end;
    if v_actual_qty >= 100000000000 then raise exception 'Số đếm vượt giới hạn cho phép'; end if;
    if v_batch_id = any(seen_batch_ids) then raise exception 'Danh sách có mã lô trùng lặp'; end if;
    seen_batch_ids := array_append(seen_batch_ids, v_batch_id);
    update public.hnm_stocktake_lines
      set actual_qty = v_actual_qty, counted_by = actor, counted_at = clock_timestamp()
      where session_id = p_session_id and hnm_stocktake_lines.batch_id = v_batch_id;
    if not found then raise exception 'Có lô không thuộc phiếu kiểm kê này'; end if;
    saved_count := saved_count + 1;
  end loop;
  if saved_count <> jsonb_array_length(p_counts) then raise exception 'Danh sách có mã lô trùng lặp'; end if;
  return saved_count;
end;
$$;

revoke all on function public.fn_create_stocktake_draft(text, date, text, text),
  public.fn_save_stocktake_counts(uuid, jsonb) from public, anon;
grant execute on function public.fn_create_stocktake_draft(text, date, text, text),
  public.fn_save_stocktake_counts(uuid, jsonb) to authenticated;

create table if not exists public.hnm_contract_addenda (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null,
  idempotency_key uuid not null unique,
  addendum_code text not null,
  title text not null,
  effective_from date not null,
  effective_to date,
  value_delta numeric(14,2) not null default 0,
  description text not null,
  status text not null default 'DRAFT' check (status in ('DRAFT')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  check (effective_to is null or effective_to >= effective_from)
);
create index if not exists hnm_contract_addenda_contract_date_idx
  on public.hnm_contract_addenda (contract_id, effective_from desc, created_at desc);
do $$
declare contract_id_type oid;
begin
  if to_regclass('public.hnm_contracts') is not null then
    select attribute.atttypid into contract_id_type
    from pg_attribute attribute
    where attribute.attrelid = to_regclass('public.hnm_contracts')
      and attribute.attname = 'id' and not attribute.attisdropped;
    if contract_id_type = 'uuid'::regtype and not exists (
      select 1 from pg_constraint where conrelid = 'public.hnm_contract_addenda'::regclass
        and conname = 'hnm_contract_addenda_contract_fk'
    ) then
      alter table public.hnm_contract_addenda
        add constraint hnm_contract_addenda_contract_fk
        foreign key (contract_id) references public.hnm_contracts(id) on delete restrict;
    end if;
  end if;
end $$;
alter table public.hnm_contract_addenda enable row level security;
revoke all on public.hnm_contract_addenda from public, anon, authenticated;
grant select on public.hnm_contract_addenda to authenticated;
drop policy if exists hnm_contract_addenda_admin_read on public.hnm_contract_addenda;
create policy hnm_contract_addenda_admin_read on public.hnm_contract_addenda
  for select to authenticated
  using (auth.uid() is not null and coalesce(public.get_user_role(auth.uid()), '') = 'ADMIN');

create or replace function public.fn_record_contract_addendum(
  p_contract_id uuid, p_key uuid, p_code text, p_title text, p_effective_from date,
  p_effective_to date, p_value_delta numeric, p_description text
) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  actor uuid := auth.uid();
  existing public.hnm_contract_addenda;
  result_id uuid;
  parent_exists boolean;
begin
  if actor is null or coalesce(public.get_user_role(actor), '') <> 'ADMIN' then
    raise exception 'Chỉ ADMIN được ghi phụ lục hợp đồng';
  end if;
  if p_contract_id is null or p_key is null or nullif(btrim(p_code), '') is null
    or nullif(btrim(p_title), '') is null or p_effective_from is null or not isfinite(p_effective_from)
    or (p_effective_to is not null and (not isfinite(p_effective_to) or p_effective_to < p_effective_from))
    or p_value_delta is null or p_value_delta::text in ('NaN','Infinity','-Infinity')
    or abs(p_value_delta) >= 1000000000000 or p_description is null
    or length(btrim(p_description)) not between 1 and 4000 then
    raise exception 'Thông tin phụ lục hợp đồng không hợp lệ';
  end if;
  if to_regclass('public.hnm_contracts') is null then
    raise exception 'Chưa có bảng hợp đồng hnm_contracts; phụ lục chưa được ghi';
  end if;
  execute 'select exists(select 1 from public.hnm_contracts where id::text = $1::text)'
    into parent_exists using p_contract_id;
  if not parent_exists then raise exception 'Không tìm thấy hợp đồng gốc'; end if;

  perform pg_advisory_xact_lock(42, hashtext(p_key::text));
  select * into existing from public.hnm_contract_addenda where idempotency_key = p_key;
  if found then
    if existing.created_by <> actor or existing.contract_id <> p_contract_id
      or existing.addendum_code <> btrim(p_code) or existing.title <> btrim(p_title)
      or existing.effective_from <> p_effective_from or existing.effective_to is distinct from p_effective_to
      or existing.value_delta <> p_value_delta or existing.description <> btrim(p_description) then
      raise exception 'Khóa chống trùng đã được dùng cho phụ lục khác';
    end if;
    return existing.id;
  end if;
  insert into public.hnm_contract_addenda(
    contract_id,idempotency_key,addendum_code,title,effective_from,effective_to,value_delta,description,created_by
  ) values (
    p_contract_id,p_key,btrim(p_code),btrim(p_title),p_effective_from,p_effective_to,p_value_delta,btrim(p_description),actor
  ) returning id into result_id;
  return result_id;
end;
$$;
revoke all on function public.fn_record_contract_addendum(uuid, uuid, text, text, date, date, numeric, text) from public, anon;
grant execute on function public.fn_record_contract_addendum(uuid, uuid, text, text, date, date, numeric, text) to authenticated;

create or replace function public.fn_recover_pos_device(p_id uuid, p_secret text)
returns public.hnm_pos_devices
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  actor uuid := auth.uid();
  device public.hnm_pos_devices;
  previous public.hnm_pos_device_credentials;
  next_hash text;
begin
  if actor is null or coalesce(public.get_user_role(actor), '') <> 'ADMIN' then
    raise exception 'Chỉ ADMIN được khôi phục liên kết POS';
  end if;
  if p_id is null or p_secret is null or p_secret !~ '^[0-9a-f]{64}$' then
    raise exception 'Thông tin khôi phục thiết bị POS không hợp lệ';
  end if;
  perform pg_advisory_xact_lock(32, hashtext(p_id::text));
  select * into device from public.hnm_pos_devices where id = p_id;
  if not found then raise exception 'Không tìm thấy thiết bị POS cần khôi phục'; end if;
  next_hash := encode(sha256(convert_to(p_secret, 'UTF8')), 'hex');
  select * into previous from public.hnm_pos_device_credentials where device_id = p_id for update;
  if not found then
    insert into public.hnm_pos_device_credentials(device_id, credential_hash, enrolled_by)
      values (p_id, next_hash, actor);
  elsif previous.credential_hash <> next_hash then
    update public.hnm_pos_device_credentials
      set credential_hash = next_hash, enrolled_by = actor where device_id = p_id;
  end if;
  return device;
end;
$$;
revoke all on function public.fn_recover_pos_device(uuid, text) from public, anon;
grant execute on function public.fn_recover_pos_device(uuid, text) to authenticated;

notify pgrst, 'reload schema';