create table public.hnm_management_reports (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  kind text not null check (kind in ('WEEKLY','AI')),
  payload jsonb not null,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default clock_timestamp()
);
alter table public.hnm_management_reports enable row level security;
revoke all on public.hnm_management_reports from public, anon, authenticated;
grant select on public.hnm_management_reports to authenticated;
create policy management_reports_read on public.hnm_management_reports for select to authenticated
  using (public.get_user_role(auth.uid()) = 'ADMIN');

create function public.fn_record_management_report(p_key uuid, p_kind text, p_payload jsonb)
returns public.hnm_management_reports language plpgsql security definer set search_path = public, pg_temp as $$
declare item public.hnm_management_reports; starts date; ends date; vals jsonb; i integer; v numeric; limits numeric[] := array[15,15,20,15,15,10,10];
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') <> 'ADMIN' then raise exception 'Chỉ ADMIN được ghi báo cáo quản trị'; end if;
  if p_key is null or p_kind is null or p_kind not in ('WEEKLY','AI') or jsonb_typeof(p_payload) is distinct from 'object'
    or jsonb_typeof(p_payload->'start') is distinct from 'string' or jsonb_typeof(p_payload->'end') is distinct from 'string'
    or p_payload->>'start' !~ '^\d{4}-\d{2}-\d{2}$' or p_payload->>'end' !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Kỳ báo cáo không hợp lệ'; end if;
  begin starts := (p_payload->>'start')::date; ends := (p_payload->>'end')::date;
  exception when invalid_datetime_format or datetime_field_overflow then raise exception 'Ngày báo cáo không hợp lệ'; end;
  if (p_kind = 'WEEKLY' and ends - starts <> 6) or (p_kind = 'AI' and ends - starts <> 29) then raise exception 'Báo cáo tuần cần 7 ngày; đánh giá AI cần 30 ngày'; end if;
  if p_kind = 'WEEKLY' then
    if jsonb_typeof(p_payload->'otCurrent') is distinct from 'number' or jsonb_typeof(p_payload->'otPrevious') is distinct from 'number'
      or jsonb_typeof(p_payload->'leftoverKg') is distinct from 'number' or jsonb_typeof(p_payload->'planned') is distinct from 'number'
      or jsonb_typeof(p_payload->'actual') is distinct from 'number' or jsonb_typeof(p_payload->'rootCause') is distinct from 'string'
      or nullif(btrim(p_payload->>'rootCause'),'') is null or jsonb_typeof(p_payload->'proposal') is distinct from 'string'
      or length(p_payload->>'rootCause') > 4000 or length(p_payload->>'proposal') > 4000 then raise exception 'Báo cáo tuần thiếu số liệu hoặc nguyên nhân OT'; end if;
    if (p_payload->>'otCurrent')::numeric not between 0 and 1000000000 or (p_payload->>'otPrevious')::numeric not between 0 and 1000000000 or (p_payload->>'leftoverKg')::numeric not between 0 and 1000000000
      or (p_payload->>'planned')::numeric not between 0 and 1000000000 or (p_payload->>'actual')::numeric not between 0 and 1000000000
      or trunc((p_payload->>'planned')::numeric) <> (p_payload->>'planned')::numeric or trunc((p_payload->>'actual')::numeric) <> (p_payload->>'actual')::numeric then raise exception 'Giờ, cân nặng và số suất không hợp lệ'; end if;
  else
    vals := p_payload->'scores';
    if jsonb_typeof(p_payload->'subject') is distinct from 'string' or nullif(btrim(p_payload->>'subject'),'') is null
      or length(p_payload->>'subject') > 200 or jsonb_typeof(vals) is distinct from 'array' then raise exception 'Đánh giá AI cần đối tượng và đủ 7 điểm'; end if;
    if jsonb_array_length(vals) <> 7 then raise exception 'Đánh giá AI cần đối tượng và đủ 7 điểm'; end if;
    for i in 0..6 loop
      if jsonb_typeof(vals->i) is distinct from 'number' then raise exception 'Điểm AI không hợp lệ'; end if;
      v := (vals->>i)::numeric;
      if v < 0 or v > limits[i+1] then raise exception 'Điểm AI vượt trọng số'; end if;
    end loop;
  end if;
  perform pg_advisory_xact_lock(33,hashtext(p_key::text));
  select * into item from public.hnm_management_reports where idempotency_key=p_key;
  if found then
    if item.created_by <> auth.uid() or item.kind <> p_kind or item.payload <> p_payload then raise exception 'Khóa chống trùng đã được dùng cho báo cáo khác'; end if;
    return item;
  end if;
  insert into public.hnm_management_reports(idempotency_key,kind,payload,created_by) values(p_key,p_kind,p_payload,auth.uid()) returning * into item;
  return item;
end $$;

create function public.fn_management_sources(p_start date, p_end date)
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') <> 'ADMIN' then raise exception 'Chỉ ADMIN được xem dữ liệu báo cáo quản trị'; end if;
  if p_start is null or p_end is null or not isfinite(p_start) or not isfinite(p_end) or p_end < p_start or p_end-p_start > 30 then raise exception 'Khoảng báo cáo không hợp lệ'; end if;
  return jsonb_build_object(
    'ncr', (select coalesce(jsonb_agg(jsonb_build_object('supplier_id',supplier_id,'report_code',report_code,'incident_date',incident_date) order by incident_date,id),'[]'::jsonb) from public.hnm_supplier_ncr where incident_date between p_start and p_end),
    'incidents', (select coalesce(jsonb_agg(jsonb_build_object('id',id,'incident_type',incident_type,'detected_at',detected_at,'status',status) order by detected_at,id),'[]'::jsonb) from public.hnm_food_safety_incidents where detected_at >= (p_start::timestamp at time zone 'Asia/Ho_Chi_Minh') and detected_at < ((p_end+1)::timestamp at time zone 'Asia/Ho_Chi_Minh'))
  );
end $$;
revoke all on function public.fn_record_management_report(uuid,text,jsonb), public.fn_management_sources(date,date) from public, anon;
grant execute on function public.fn_record_management_report(uuid,text,jsonb), public.fn_management_sources(date,date) to authenticated;
notify pgrst, 'reload schema';
