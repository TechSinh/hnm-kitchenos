-- Danh mục chuẩn bị Chặng 2; chưa xác thực thiết bị hoặc chặn giao dịch POS cũ.
create table public.hnm_pos_devices (
  id uuid primary key,
  device_name text not null check (length(btrim(device_name)) between 1 and 100),
  floor smallint not null check (floor in (2, 4)),
  registered_by uuid not null references auth.users(id) on delete restrict,
  registered_at timestamptz not null default now()
);

create unique index hnm_pos_devices_name_idx
  on public.hnm_pos_devices (lower(btrim(device_name)));
alter table public.hnm_pos_devices enable row level security;
revoke all on public.hnm_pos_devices from public, anon, authenticated;

create function public.fn_list_pos_devices()
returns setof public.hnm_pos_devices
language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') <> 'ADMIN' then
    raise exception 'Chỉ quản trị viên được xem danh mục thiết bị POS';
  end if;
  return query select * from public.hnm_pos_devices order by registered_at, id;
end;
$$;

create function public.fn_register_pos_device(p_id uuid, p_name text, p_floor smallint)
returns public.hnm_pos_devices
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  existing public.hnm_pos_devices;
  normalized_name text := btrim(p_name);
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') <> 'ADMIN' then
    raise exception 'Chỉ quản trị viên được đăng ký thiết bị POS';
  end if;
  if p_id is null or normalized_name is null or length(normalized_name) not between 1 and 100
    or p_floor is null or p_floor not in (2, 4) then
    raise exception 'Mã, tên hoặc tầng thiết bị POS không hợp lệ';
  end if;
  perform pg_advisory_xact_lock(31, hashtext(p_id::text));
  select * into existing from public.hnm_pos_devices where id = p_id;
  if found then
    if existing.registered_by <> auth.uid() or existing.device_name <> normalized_name
      or existing.floor <> p_floor then
      raise exception 'Mã thiết bị đã được dùng cho thông tin khác';
    end if;
    return existing;
  end if;
  begin
    insert into public.hnm_pos_devices(id, device_name, floor, registered_by)
      values (p_id, normalized_name, p_floor, auth.uid()) returning * into existing;
  exception when unique_violation then
    raise exception 'Tên thiết bị POS đã được đăng ký';
  end;
  return existing;
end;
$$;

revoke all on function public.fn_list_pos_devices(), public.fn_register_pos_device(uuid, text, smallint)
  from public, anon;
grant execute on function public.fn_list_pos_devices(), public.fn_register_pos_device(uuid, text, smallint)
  to authenticated;
notify pgrst, 'reload schema';
