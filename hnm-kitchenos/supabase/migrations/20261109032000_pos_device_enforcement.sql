-- Transição de POS: dispositivos existentes precisam ser vinculados antes de vender.
create table public.hnm_pos_device_credentials (
  device_id uuid primary key references public.hnm_pos_devices(id) on delete restrict,
  credential_hash text not null,
  enrolled_by uuid not null references auth.users(id) on delete restrict
);
alter table public.hnm_pos_device_credentials enable row level security;
revoke all on public.hnm_pos_device_credentials from public, anon, authenticated;

alter table public.sales_transactions
  add column if not exists pos_device_id uuid references public.hnm_pos_devices(id) on delete restrict;

create function public.fn_enroll_pos_device(p_id uuid, p_name text, p_floor smallint, p_secret text)
returns public.hnm_pos_devices language plpgsql security definer set search_path = public, pg_temp
as $$
declare device public.hnm_pos_devices; credential public.hnm_pos_device_credentials;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') <> 'ADMIN' then
    raise exception 'Chỉ ADMIN được liên kết thiết bị POS';
  end if;
  if p_secret is null or p_secret !~ '^[0-9a-f]{64}$' then
    raise exception 'Thông tin xác thực thiết bị POS không hợp lệ';
  end if;
  perform pg_advisory_xact_lock(32, hashtext(p_id::text));
  device := public.fn_register_pos_device(p_id, p_name, p_floor);
  select * into credential from public.hnm_pos_device_credentials where device_id = p_id;
  if found then
    if credential.enrolled_by <> auth.uid()
      or credential.credential_hash <> encode(sha256(convert_to(p_secret, 'UTF8')), 'hex') then
      raise exception 'Thiết bị đã có thông tin xác thực khác';
    end if;
  else
    insert into public.hnm_pos_device_credentials(device_id, credential_hash, enrolled_by)
    values (p_id, encode(sha256(convert_to(p_secret, 'UTF8')), 'hex'), auth.uid());
  end if;
  return device;
end $$;

create function public.fn_create_pos_transaction_device(
  p_catalog_source text, p_items jsonb, p_method text, p_amount_collected numeric,
  p_customer_type text, p_floor smallint, p_location text, p_origin_user_id uuid,
  p_idempotency_key uuid, p_device_id uuid, p_device_secret text
) returns uuid language plpgsql security definer set search_path = public, pg_temp
as $$
declare device_floor smallint; existing_device uuid; transaction_id uuid;
begin
  if auth.uid() is null or p_origin_user_id is distinct from auth.uid() then
    raise exception 'Phiên đăng nhập không khớp nhân viên tạo giao dịch';
  end if;
  if p_device_id is null or p_device_secret is null or p_device_secret !~ '^[0-9a-f]{64}$'
    or p_idempotency_key is null then
    raise exception 'Dispositivo POS não vinculado; procure o administrador';
  end if;
  select d.floor into device_floor from public.hnm_pos_devices d
    join public.hnm_pos_device_credentials c on c.device_id = d.id
    where d.id = p_device_id
      and c.credential_hash = encode(sha256(convert_to(p_device_secret, 'UTF8')), 'hex');
  if not found or p_floor is distinct from device_floor or device_floor not in (2, 4) then
    raise exception 'Thiết bị POS hoặc tầng không hợp lệ';
  end if;
  perform pg_advisory_xact_lock(3, hashtext(p_idempotency_key::text));
  select pos_device_id into existing_device from public.sales_transactions
    where idempotency_key = p_idempotency_key;
  if found and existing_device is distinct from p_device_id then
    raise exception 'Giao dịch trước không thuộc thiết bị; cần đối soát';
  end if;
  transaction_id := public.fn_create_pos_transaction(p_catalog_source, p_items, p_method,
    p_amount_collected, p_customer_type, p_floor, p_location, p_origin_user_id, p_idempotency_key);
  update public.sales_transactions set pos_device_id = p_device_id
    where id = transaction_id and pos_device_id is null;
  return transaction_id;
end $$;

revoke execute on function public.fn_create_pos_transaction(text, jsonb, text, numeric, text, smallint, text, uuid, uuid)
  from public, anon, authenticated;
revoke all on function public.fn_enroll_pos_device(uuid, text, smallint, text),
  public.fn_create_pos_transaction_device(text, jsonb, text, numeric, text, smallint, text, uuid, uuid, uuid, text)
  from public, anon;
grant execute on function public.fn_enroll_pos_device(uuid, text, smallint, text),
  public.fn_create_pos_transaction_device(text, jsonb, text, numeric, text, smallint, text, uuid, uuid, uuid, text)
  to authenticated;
notify pgrst, 'reload schema';
