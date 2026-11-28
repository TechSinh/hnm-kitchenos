create table public.hnm_storage_incidents (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  created_by uuid not null references auth.users(id) on delete restrict,
  location text not null,
  description text not null,
  detected_at timestamptz not null,
  reported_at timestamptz not null,
  report_code text not null default 'C.5.01-BM',
  late boolean not null,
  check (reported_at >= detected_at)
);
alter table public.hnm_storage_incidents enable row level security;
revoke all on public.hnm_storage_incidents from public, anon, authenticated;
grant select on public.hnm_storage_incidents to authenticated;
create policy storage_incidents_read on public.hnm_storage_incidents for select to authenticated
  using (public.get_user_role(auth.uid()) in ('ADMIN', 'WAREHOUSE', 'CHEF', 'QA'));

create function public.fn_record_storage_incident(p_key uuid, p_location text, p_description text, p_detected_at timestamptz)
returns public.hnm_storage_incidents language plpgsql security definer set search_path = public, pg_temp as $$
declare item public.hnm_storage_incidents; reported timestamptz;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN','WAREHOUSE','CHEF','QA') then
    raise exception 'Không có quyền ghi sự cố kho';
  end if;
  if p_key is null or nullif(btrim(p_location),'') is null or nullif(btrim(p_description),'') is null
    or p_detected_at is null or not isfinite(p_detected_at) then
    raise exception 'C.5.01-BM: Cần địa điểm, nội dung và thời điểm phát hiện';
  end if;
  perform pg_advisory_xact_lock(21, hashtext(p_key::text));
  select * into item from public.hnm_storage_incidents where idempotency_key = p_key;
  if found then
    if item.created_by <> auth.uid() or item.location <> btrim(p_location)
      or item.description <> btrim(p_description) or item.detected_at <> p_detected_at then
      raise exception 'Khóa chống trùng đã được dùng cho sự cố khác';
    end if;
    return item;
  end if;
  reported := clock_timestamp();
  if p_detected_at > reported then raise exception 'Thời điểm phát hiện không được ở tương lai'; end if;
  insert into public.hnm_storage_incidents(idempotency_key, created_by, location, description, detected_at, reported_at, late)
  values(p_key, auth.uid(), btrim(p_location), btrim(p_description), p_detected_at, reported, reported - p_detected_at > interval '30 minutes')
  returning * into item;
  return item;
end $$;
revoke all on function public.fn_record_storage_incident(uuid,text,text,timestamptz) from public, anon;
grant execute on function public.fn_record_storage_incident(uuid,text,text,timestamptz) to authenticated;
notify pgrst, 'reload schema';
