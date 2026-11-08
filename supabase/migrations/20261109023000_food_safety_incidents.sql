create table public.hnm_food_safety_incidents (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  incident_type text not null check (incident_type in ('SPOILED_FOOD','DAMAGED_PACKAGING','OTHER')),
  location text not null,
  description text not null,
  detected_at timestamptz not null,
  reported_at timestamptz not null,
  reported_by uuid not null references auth.users(id) on delete restrict,
  status text not null check (status in ('EMERGENCY_ACTIVE','CLOSED')),
  initial_late boolean not null,
  rca_required boolean not null,
  rca_text text,
  rca_submitted_at timestamptz,
  rca_submitted_by uuid references auth.users(id) on delete restrict,
  check (reported_at >= detected_at)
);
create table public.hnm_food_safety_incident_updates (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  incident_id uuid not null references public.hnm_food_safety_incidents(id) on delete restrict,
  note text not null,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default clock_timestamp()
);
create table public.hnm_food_safety_alerts (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.hnm_food_safety_incidents(id) on delete restrict,
  recipient_role text not null check (recipient_role in ('CHEF','QA')),
  created_at timestamptz not null,
  unique(incident_id, recipient_role)
);
alter table public.hnm_food_safety_incidents enable row level security;
alter table public.hnm_food_safety_incident_updates enable row level security;
alter table public.hnm_food_safety_alerts enable row level security;
revoke all on public.hnm_food_safety_incidents, public.hnm_food_safety_incident_updates, public.hnm_food_safety_alerts from public, anon, authenticated;
grant select on public.hnm_food_safety_incidents, public.hnm_food_safety_incident_updates, public.hnm_food_safety_alerts to authenticated;
create policy safety_incidents_read on public.hnm_food_safety_incidents for select to authenticated using (public.get_user_role(auth.uid()) in ('ADMIN','CHEF','QA','WAREHOUSE'));
create policy safety_updates_read on public.hnm_food_safety_incident_updates for select to authenticated using (public.get_user_role(auth.uid()) in ('ADMIN','CHEF','QA','WAREHOUSE'));
create policy safety_alerts_read on public.hnm_food_safety_alerts for select to authenticated using (public.get_user_role(auth.uid()) in ('ADMIN', recipient_role));

create function public.fn_record_food_safety_incident(p_key uuid, p_type text, p_location text, p_description text, p_detected timestamptz)
returns public.hnm_food_safety_incidents language plpgsql security definer set search_path = public, pg_temp as $$
declare item public.hnm_food_safety_incidents; reported timestamptz; month_start date; previous_count bigint;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','CHEF','QA','WAREHOUSE') then raise exception 'Không có quyền ghi sự cố ATTP'; end if;
  if p_key is null or p_type is null or p_type not in ('SPOILED_FOOD','DAMAGED_PACKAGING','OTHER') or nullif(btrim(p_location),'') is null
    or nullif(btrim(p_description),'') is null or p_detected is null or not isfinite(p_detected) then raise exception 'Thông tin sự cố ATTP không hợp lệ'; end if;
  perform pg_advisory_xact_lock(24, hashtext(p_key::text));
  select * into item from public.hnm_food_safety_incidents where idempotency_key=p_key;
  if found then
    if item.reported_by <> auth.uid() or item.incident_type <> p_type or item.location <> btrim(p_location) or item.description <> btrim(p_description) or item.detected_at <> p_detected then raise exception 'Khóa chống trùng đã được dùng cho sự cố khác'; end if;
    return item;
  end if;
  reported := clock_timestamp();
  if p_detected > reported then raise exception 'Thời điểm phát hiện không được ở tương lai'; end if;
  month_start := date_trunc('month', p_detected at time zone 'Asia/Ho_Chi_Minh')::date;
  perform pg_advisory_xact_lock(25,hashtext(p_type || month_start::text));
  select count(*) into previous_count from public.hnm_food_safety_incidents
    where incident_type=p_type and (detected_at at time zone 'Asia/Ho_Chi_Minh')::date >= month_start
      and (detected_at at time zone 'Asia/Ho_Chi_Minh')::date < (month_start + interval '1 month')::date;
  insert into public.hnm_food_safety_incidents(idempotency_key,incident_type,location,description,detected_at,reported_at,reported_by,status,initial_late,rca_required)
  values(p_key,p_type,btrim(p_location),btrim(p_description),p_detected,reported,auth.uid(),'EMERGENCY_ACTIVE',reported-p_detected > interval '15 minutes',previous_count >= 1)
  returning * into item;
  insert into public.hnm_food_safety_alerts(incident_id,recipient_role,created_at) values(item.id,'CHEF',reported),(item.id,'QA',reported);
  return item;
end $$;

create function public.fn_add_food_safety_update(p_key uuid,p_incident uuid,p_note text)
returns public.hnm_food_safety_incident_updates language plpgsql security definer set search_path = public, pg_temp as $$
declare item public.hnm_food_safety_incident_updates; state text;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','CHEF','QA','WAREHOUSE') then raise exception 'Không có quyền cập nhật sự cố ATTP'; end if;
  if p_key is null or p_incident is null or nullif(btrim(p_note),'') is null then raise exception 'Nhập nội dung diễn biến'; end if;
  perform pg_advisory_xact_lock(26,hashtext(p_key::text));
  select * into item from public.hnm_food_safety_incident_updates where idempotency_key=p_key;
  if found then
    if item.incident_id <> p_incident or item.note <> btrim(p_note) or item.created_by <> auth.uid() then raise exception 'Khóa chống trùng đã được dùng cho diễn biến khác'; end if;
    return item;
  end if;
  select status into state from public.hnm_food_safety_incidents where id=p_incident for update;
  if state is distinct from 'EMERGENCY_ACTIVE' then raise exception 'Sự cố không tồn tại hoặc không còn khẩn cấp'; end if;
  insert into public.hnm_food_safety_incident_updates(idempotency_key,incident_id,note,created_by) values(p_key,p_incident,btrim(p_note),auth.uid()) returning * into item;
  return item;
end $$;
create function public.fn_submit_food_safety_rca(p_incident uuid,p_text text)
returns public.hnm_food_safety_incidents language plpgsql security definer set search_path = public, pg_temp as $$
declare item public.hnm_food_safety_incidents;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','QA') then raise exception 'Chỉ QA hoặc ADMIN được trình RCA ATTP'; end if;
  if nullif(btrim(p_text),'') is null then raise exception 'Nhập nội dung RCA'; end if;
  select * into item from public.hnm_food_safety_incidents where id=p_incident for update;
  if not found or not item.rca_required then raise exception 'Sự cố không có yêu cầu RCA'; end if;
  if item.rca_submitted_at is not null then
    if item.rca_text <> btrim(p_text) or item.rca_submitted_by <> auth.uid() then raise exception 'RCA đã được trình'; end if;
    return item;
  end if;
  update public.hnm_food_safety_incidents set rca_text=btrim(p_text),rca_submitted_at=clock_timestamp(),rca_submitted_by=auth.uid()
    where id=p_incident returning * into item;
  return item;
end $$;

create function public.fn_close_food_safety_incident(p_incident uuid)
returns public.hnm_food_safety_incidents language plpgsql security definer set search_path = public, pg_temp as $$
declare item public.hnm_food_safety_incidents;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','QA') then raise exception 'Chỉ QA hoặc ADMIN được kết thúc sự cố'; end if;
  select * into item from public.hnm_food_safety_incidents where id=p_incident for update;
  if not found then raise exception 'Không tìm thấy sự cố'; end if;
  if item.status = 'CLOSED' then return item; end if;
  if item.rca_required and item.rca_submitted_at is null then raise exception 'Phải trình RCA trước khi kết thúc sự cố tái diễn'; end if;
  if not exists (select 1 from public.hnm_food_safety_incident_updates where incident_id=p_incident) then raise exception 'Cần ít nhất một nhật ký diễn biến trước khi kết thúc'; end if;
  update public.hnm_food_safety_incidents set status='CLOSED' where id=p_incident returning * into item;
  return item;
end $$;
revoke all on function public.fn_record_food_safety_incident(uuid,text,text,text,timestamptz), public.fn_add_food_safety_update(uuid,uuid,text) from public, anon;
grant execute on function public.fn_record_food_safety_incident(uuid,text,text,text,timestamptz), public.fn_add_food_safety_update(uuid,uuid,text) to authenticated;
revoke all on function public.fn_submit_food_safety_rca(uuid,text), public.fn_close_food_safety_incident(uuid) from public, anon;
grant execute on function public.fn_submit_food_safety_rca(uuid,text), public.fn_close_food_safety_incident(uuid) to authenticated;
notify pgrst, 'reload schema';
