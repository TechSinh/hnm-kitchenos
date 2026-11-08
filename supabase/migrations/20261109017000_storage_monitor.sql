create table public.hnm_storage_checks (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  created_by uuid not null references auth.users(id) on delete restrict,
  location text not null,
  check_date date not null,
  shift text not null check (shift in ('SHIFT_MORNING','SHIFT_AFTERNOON')),
  kind text not null check (kind in ('DRY_STORAGE','CHILLER','FREEZER')),
  temperature numeric not null,
  details jsonb not null,
  issues text[] not null,
  created_at timestamptz not null default now(),
  unique(location, check_date, shift)
);
alter table public.hnm_storage_checks enable row level security;
revoke all on public.hnm_storage_checks from public, anon, authenticated;
grant select on public.hnm_storage_checks to authenticated;
create policy storage_checks_read on public.hnm_storage_checks for select to authenticated using (public.get_user_role(auth.uid()) in ('ADMIN','WAREHOUSE','QA'));

create function public.fn_record_storage_check(p_key uuid, p_data jsonb)
returns public.hnm_storage_checks language plpgsql security definer set search_path=public,pg_temp as $$
declare result public.hnm_storage_checks; temp numeric; floor_cm numeric; wall_cm numeric; issues text[] := array[]::text[]; date_value date;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN','WAREHOUSE','QA') then raise exception 'Không có quyền ghi nhật ký kho'; end if;
  if p_key is null or jsonb_typeof(p_data) is distinct from 'object' or nullif(btrim(p_data->>'location'),'') is null
    or coalesce(p_data->>'shift','') not in ('SHIFT_MORNING','SHIFT_AFTERNOON') or nullif(p_data->>'date','') is null then raise exception 'Thông tin ca và kho không hợp lệ'; end if;
  date_value := (p_data->>'date')::date;
  temp := nullif(p_data->>'temperature','')::numeric;
  if not isfinite(date_value) or temp is null or temp::text in ('NaN','Infinity','-Infinity') then raise exception 'Ngày hoặc nhiệt độ không hợp lệ'; end if;
  perform pg_advisory_xact_lock(19,hashtext(p_key::text));
  select * into result from public.hnm_storage_checks where idempotency_key=p_key;
  if found then
    if result.created_by <> auth.uid() or result.details is distinct from p_data then raise exception 'Khóa chống trùng đã được dùng cho nhật ký khác'; end if;
    return result;
  end if;
  case p_data->>'kind'
    when 'DRY_STORAGE' then
      floor_cm := nullif(p_data->>'floor','')::numeric;
      wall_cm := nullif(p_data->>'wall','')::numeric;
      if floor_cm is null or wall_cm is null or floor_cm::text in ('NaN','Infinity','-Infinity') or wall_cm::text in ('NaN','Infinity','-Infinity') or floor_cm < 0 or wall_cm < 0 then raise exception 'Kho khô: khoảng cách không hợp lệ'; end if;
      if floor_cm < 15 or wall_cm < 20 or temp >= 25 then issues := array_append(issues,'Kho khô: cách sàn ≥15cm, tường ≥20cm, nhiệt độ <25°C.'); end if;
    when 'CHILLER' then
      if coalesce(p_data->>'range','') not in ('STANDARD_0_5','SAMPLE_2_8') then raise exception 'C.5.04-BM: Dải nhiệt độ không hợp lệ'; end if;
      if p_data->>'shelf' is distinct from 'COOKED_VEGETABLE_RAW' then raise exception 'C.5.04-BM: Ngăn trên chín, giữa rau, dưới thực phẩm sống'; end if;
      if (p_data->>'range' = 'STANDARD_0_5' and temp not between 0 and 5) or (p_data->>'range' = 'SAMPLE_2_8' and temp not between 2 and 8) then issues := array_append(issues,'C.5.04-BM: Nhiệt độ ngoài dải cấu hình.'); end if;
    when 'FREEZER' then
      if nullif(btrim(p_data->>'itemName'),'') is null or nullif(p_data->>'frozenDate','') is null or nullif(p_data->>'expiryDate','') is null
        or (p_data->>'expiryDate')::date < (p_data->>'frozenDate')::date then raise exception 'C.5.02-BM: Nhãn tên, ngày cấp đông và hạn sử dụng không hợp lệ'; end if;
      if not isfinite((p_data->>'frozenDate')::date) or not isfinite((p_data->>'expiryDate')::date) then raise exception 'C.5.02-BM: Ngày trên nhãn không hợp lệ'; end if;
      if temp > -18 then issues := array_append(issues,'C.5.02-BM: Tủ đông phải ≤ -18°C.'); end if;
    else raise exception 'Loại kho/tủ không hợp lệ';
  end case;
  insert into public.hnm_storage_checks(idempotency_key,created_by,location,check_date,shift,kind,temperature,details,issues)
  values(p_key,auth.uid(),btrim(p_data->>'location'),date_value,p_data->>'shift',p_data->>'kind',temp,p_data,issues) returning * into result;
  return result;
end $$;
revoke all on function public.fn_record_storage_check(uuid,jsonb) from public, anon;
grant execute on function public.fn_record_storage_check(uuid,jsonb) to authenticated;
notify pgrst, 'reload schema';
