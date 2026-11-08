-- Cấp chức danh bằng quy trình quản trị cơ sở dữ liệu tin cậy, không qua người dùng ứng dụng.
create table public.hnm_supplier_price_positions (
  user_id uuid primary key references auth.users(id) on delete restrict,
  position_code text not null check (position_code in ('TQL_DU_AN','KE_TOAN_DU_AN')),
  assigned_at timestamptz not null default clock_timestamp()
);
alter table public.hnm_supplier_price_positions enable row level security;
revoke all on public.hnm_supplier_price_positions from public, anon, authenticated;

create function public.fn_can_manage_supplier_prices()
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select auth.uid() is not null and exists (
    select 1 from public.hnm_supplier_price_positions
    where user_id = auth.uid() and position_code in ('TQL_DU_AN','KE_TOAN_DU_AN')
  );
$$;
revoke all on function public.fn_can_manage_supplier_prices() from public, anon;
grant execute on function public.fn_can_manage_supplier_prices() to authenticated;

create function public.fn_guard_supplier_price_write()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.fn_can_manage_supplier_prices() then
    raise exception 'Chỉ TQL_DU_AN hoặc KE_TOAN_DU_AN được thay đổi đơn giá nhà cung cấp';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
revoke all on function public.fn_guard_supplier_price_write() from public, anon, authenticated;

do $$
declare table_name text;
begin
  foreach table_name in array array['supplier_prices','supplier_price_history','confidential_supplier_contracts'] loop
    execute format('create trigger supplier_price_position_guard before insert or update or delete on public.%I for each row execute function public.fn_guard_supplier_price_write()', table_name);
  end loop;
  foreach table_name in array array['supplier_prices','supplier_price_history'] loop
    execute format('create policy supplier_price_position_write on public.%I for all to authenticated using (public.fn_can_manage_supplier_prices()) with check (public.fn_can_manage_supplier_prices())', table_name);
    execute format('create policy supplier_price_position_restrict_insert on public.%I as restrictive for insert to authenticated with check (public.fn_can_manage_supplier_prices())', table_name);
    execute format('create policy supplier_price_position_restrict_update on public.%I as restrictive for update to authenticated using (public.fn_can_manage_supplier_prices()) with check (public.fn_can_manage_supplier_prices())', table_name);
    execute format('create policy supplier_price_position_restrict_delete on public.%I as restrictive for delete to authenticated using (public.fn_can_manage_supplier_prices())', table_name);
    execute format('grant insert, update, delete on public.%I to authenticated', table_name);
  end loop;
end $$;

create policy supplier_contract_position_read on public.confidential_supplier_contracts
  for select to authenticated using (public.fn_can_manage_supplier_prices());

create or replace function public.fn_create_supplier_contract(
  p_supplier_id text, p_ingredient_id text, p_contract_unit_price numeric,
  p_effective_from date, p_effective_to date, p_idempotency_key text
) returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare result uuid; previous public.confidential_supplier_contracts%rowtype; ingredient_uuid uuid;
begin
  if not public.fn_can_manage_supplier_prices() then
    raise exception 'Chỉ TQL_DU_AN hoặc KE_TOAN_DU_AN được thay đổi đơn giá nhà cung cấp';
  end if;
  if nullif(btrim(p_idempotency_key), '') is null or nullif(btrim(p_supplier_id), '') is null
    or nullif(btrim(p_ingredient_id), '') is null or p_contract_unit_price is null
    or p_contract_unit_price::text in ('NaN','Infinity','-Infinity') or p_contract_unit_price < 0
    or p_effective_from is null or not isfinite(p_effective_from)
    or (p_effective_to is not null and (not isfinite(p_effective_to) or p_effective_to < p_effective_from)) then
    raise exception 'Thông tin giá hợp đồng không hợp lệ';
  end if;
  if not exists (select 1 from public.suppliers where supplier_id::text = p_supplier_id) then
    raise exception 'Không tìm thấy nhà cung cấp';
  end if;
  begin
    ingredient_uuid := p_ingredient_id::uuid;
  exception when invalid_text_representation then
    raise exception 'Mã nguyên liệu phải là UUID hợp lệ';
  end;
  perform pg_advisory_xact_lock(1, hashtext(p_idempotency_key));
  select * into previous from public.confidential_supplier_contracts where idempotency_key = p_idempotency_key;
  if found then
    if previous.supplier_id <> p_supplier_id or previous.ingredient_id <> ingredient_uuid
      or previous.contract_unit_price <> p_contract_unit_price or previous.effective_from <> p_effective_from
      or previous.effective_to is distinct from p_effective_to then
      raise exception 'Khóa idempotency đã được dùng cho thông tin hợp đồng khác';
    end if;
    return previous.contract_id;
  end if;
  perform pg_advisory_xact_lock(0, hashtext(jsonb_build_array(p_supplier_id, p_ingredient_id)::text));
  if exists (select 1 from public.confidential_supplier_contracts c where c.supplier_id = p_supplier_id
    and c.ingredient_id = ingredient_uuid and c.is_active
    and daterange(c.effective_from, c.effective_to, '[]') && daterange(p_effective_from, p_effective_to, '[]')) then
    raise exception 'Khoảng hiệu lực bị trùng với hợp đồng đang hoạt động';
  end if;
  insert into public.confidential_supplier_contracts(supplier_id,ingredient_id,contract_unit_price,effective_from,effective_to,is_active,idempotency_key)
  values(p_supplier_id,ingredient_uuid,p_contract_unit_price,p_effective_from,p_effective_to,true,p_idempotency_key)
  returning contract_id into result;
  return result;
end $$;

-- Chưa đánh dấu synced nếu chưa có giao thức khóa bán và xác nhận hàng đợi.
create table public.hnm_pos_device_sync_status (
  shift_date date not null,
  device_id uuid not null references public.hnm_pos_devices(id) on delete restrict,
  synced boolean not null default false check (synced = false),
  primary key (shift_date, device_id)
);
alter table public.hnm_pos_device_sync_status enable row level security;
revoke all on public.hnm_pos_device_sync_status from public, anon, authenticated;

create function public.fn_pos_sync_status(p_date date, p_floor smallint)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare device_count bigint; synced_count bigint;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN','CASHIER') then
    raise exception 'Không có quyền xem trạng thái đồng bộ POS';
  end if;
  if p_date is null or not isfinite(p_date) or p_floor is null or p_floor not in (2,4) then
    raise exception 'Ngày hoặc tầng POS không hợp lệ';
  end if;
  select count(*), count(*) filter (where s.synced)
    into device_count, synced_count from public.hnm_pos_devices d
    left join public.hnm_pos_device_sync_status s on s.device_id = d.id and s.shift_date = p_date
    where d.floor = p_floor and d.registered_at < ((p_date + time '13:00') at time zone 'Asia/Ho_Chi_Minh');
  return jsonb_build_object('devices',device_count,'synced',synced_count,'close_available',false);
end $$;
revoke all on function public.fn_pos_sync_status(date,smallint) from public, anon;
grant execute on function public.fn_pos_sync_status(date,smallint) to authenticated;
notify pgrst, 'reload schema';
