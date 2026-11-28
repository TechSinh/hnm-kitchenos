alter table public.hnm_management_reports
  add column archived_at timestamptz;

create table public.hnm_management_report_changes (
  idempotency_key uuid primary key,
  original_id uuid not null references public.hnm_management_reports(id) on delete restrict,
  replacement_id uuid references public.hnm_management_reports(id) on delete restrict,
  action text not null check (action in ('REVISE','ARCHIVE')),
  request_payload jsonb,
  reason text not null,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default clock_timestamp()
);
alter table public.hnm_management_report_changes enable row level security;
revoke all on public.hnm_management_report_changes from public, anon, authenticated;
grant select on public.hnm_management_report_changes to authenticated;
create policy management_report_changes_read on public.hnm_management_report_changes
  for select to authenticated using (public.get_user_role(auth.uid()) = 'ADMIN');

create function public.fn_change_management_report(
  p_key uuid, p_id uuid, p_action text, p_payload jsonb, p_reason text
) returns public.hnm_management_reports
language plpgsql security definer set search_path = public, pg_temp as $$
declare old_report public.hnm_management_reports; result public.hnm_management_reports;
  previous public.hnm_management_report_changes;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') <> 'ADMIN' then
    raise exception 'Chỉ ADMIN được điều chỉnh báo cáo quản trị';
  end if;
  if p_key is null or p_id is null or p_action is null or p_action not in ('REVISE','ARCHIVE')
    or p_reason is null or length(btrim(p_reason)) not between 1 and 2000
    or (p_action = 'REVISE' and jsonb_typeof(p_payload) is distinct from 'object')
    or (p_action = 'ARCHIVE' and p_payload is not null) then
    raise exception 'Yêu cầu điều chỉnh báo cáo không hợp lệ';
  end if;
  perform pg_advisory_xact_lock(34, hashtext(p_key::text));
  select * into previous from public.hnm_management_report_changes where idempotency_key = p_key;
  if found then
    if previous.created_by is distinct from auth.uid() or previous.original_id is distinct from p_id
      or previous.action is distinct from p_action or previous.request_payload is distinct from p_payload
      or previous.reason is distinct from btrim(p_reason) then
      raise exception 'Khóa chống trùng đã được dùng cho yêu cầu khác';
    end if;
    select * into result from public.hnm_management_reports where id = coalesce(previous.replacement_id, previous.original_id);
    return result;
  end if;
  select * into old_report from public.hnm_management_reports where id = p_id for update;
  if not found or old_report.archived_at is not null then
    raise exception 'Báo cáo không tồn tại hoặc đã được lưu trữ; tải lại danh sách';
  end if;
  if p_action = 'REVISE' then
    perform pg_advisory_xact_lock(33, hashtext(p_key::text));
    if exists (select 1 from public.hnm_management_reports where idempotency_key = p_key) then
      raise exception 'Khóa chống trùng đã được dùng cho báo cáo khác';
    end if;
    result := public.fn_record_management_report(p_key, old_report.kind, p_payload);
    if result.id = old_report.id then raise exception 'Phiên bản mới không hợp lệ'; end if;
  end if;
  update public.hnm_management_reports set archived_at = clock_timestamp() where id = p_id returning * into old_report;
  insert into public.hnm_management_report_changes(idempotency_key,original_id,replacement_id,action,request_payload,reason,created_by)
    values(p_key,p_id,case when p_action = 'REVISE' then result.id else null end,p_action,p_payload,btrim(p_reason),auth.uid());
  if p_action = 'ARCHIVE' then return old_report; end if;
  return result;
end $$;
revoke all on function public.fn_change_management_report(uuid,uuid,text,jsonb,text) from public, anon;
grant execute on function public.fn_change_management_report(uuid,uuid,text,jsonb,text) to authenticated;
notify pgrst, 'reload schema';
