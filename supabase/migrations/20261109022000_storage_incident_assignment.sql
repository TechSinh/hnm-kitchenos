create table public.hnm_storage_incident_assignments (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  incident_id uuid not null references public.hnm_storage_incidents(id) on delete restrict,
  staff_code text not null,
  assigned_by uuid not null references auth.users(id) on delete restrict,
  assigned_at timestamptz not null default clock_timestamp()
);
alter table public.hnm_storage_incident_assignments enable row level security;
revoke all on public.hnm_storage_incident_assignments from public, anon, authenticated;
grant select on public.hnm_storage_incident_assignments to authenticated;
create policy storage_assignments_read on public.hnm_storage_incident_assignments for select to authenticated
  using (public.get_user_role(auth.uid()) in ('ADMIN','WAREHOUSE','CHEF','QA'));

create function public.fn_assign_storage_incident(p_key uuid, p_incident uuid, p_staff_code text)
returns public.hnm_storage_incident_assignments language plpgsql security definer set search_path = public, pg_temp as $$
declare item public.hnm_storage_incident_assignments;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN','QA','WAREHOUSE') then
    raise exception 'Không có quyền phân công sự cố kho';
  end if;
  if p_key is null or p_incident is null or nullif(btrim(p_staff_code),'') is null then raise exception 'Chọn sự cố và nhân sự xử lý'; end if;
  perform pg_advisory_xact_lock(23, hashtext(p_key::text));
  select * into item from public.hnm_storage_incident_assignments where idempotency_key = p_key;
  if found then
    if item.incident_id <> p_incident or item.staff_code <> btrim(p_staff_code) or item.assigned_by <> auth.uid() then raise exception 'Khóa chống trùng đã được dùng cho phân công khác'; end if;
    return item;
  end if;
  if not exists (select 1 from public.hnm_storage_incidents where id = p_incident) then raise exception 'Không tìm thấy sự cố kho'; end if;
  if not exists (select 1 from public.staff where staff_code = btrim(p_staff_code)) then raise exception 'Không tìm thấy nhân sự'; end if;
  insert into public.hnm_storage_incident_assignments(idempotency_key, incident_id, staff_code, assigned_by)
  values(p_key, p_incident, btrim(p_staff_code), auth.uid()) returning * into item;
  return item;
end $$;
revoke all on function public.fn_assign_storage_incident(uuid,uuid,text) from public, anon;
grant execute on function public.fn_assign_storage_incident(uuid,uuid,text) to authenticated;
notify pgrst, 'reload schema';
