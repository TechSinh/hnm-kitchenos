alter table public.hnm_supplier_ncr add column if not exists location text, add column if not exists description text;
drop policy if exists supplier_ncr_read on public.hnm_supplier_ncr;
create policy supplier_ncr_read on public.hnm_supplier_ncr for select to authenticated
  using (public.get_user_role(auth.uid()) in ('ADMIN','QA','WAREHOUSE'));

create function public.fn_record_supplier_ncr_in_warehouse(p_key uuid, p_supplier text, p_code text, p_date date, p_location text, p_description text)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare ncr_id uuid; current_record public.hnm_supplier_ncr;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN','QA') then raise exception 'Không có quyền ghi NCR NCC'; end if;
  if nullif(btrim(p_location),'') is null or nullif(btrim(p_description),'') is null then raise exception 'C.5.01-BM: Cần địa điểm kho và nội dung NCR'; end if;
  ncr_id := public.fn_record_supplier_ncr(p_key,p_supplier,p_code,p_date);
  select * into current_record from public.hnm_supplier_ncr where id=ncr_id for update;
  if current_record.location is not null then
    if current_record.location is distinct from btrim(p_location) or current_record.description is distinct from btrim(p_description) then
      raise exception 'Khóa chống trùng đã được dùng cho nội dung NCR khác';
    end if;
    return ncr_id;
  end if;
  update public.hnm_supplier_ncr set location=btrim(p_location),description=btrim(p_description) where id=ncr_id;
  return ncr_id;
end $$;
revoke all on function public.fn_record_supplier_ncr(uuid,text,text,date) from public, anon, authenticated;
revoke all on function public.fn_record_supplier_ncr_in_warehouse(uuid,text,text,date,text,text) from public, anon;
grant execute on function public.fn_record_supplier_ncr_in_warehouse(uuid,text,text,date,text,text) to authenticated;
alter function public.fn_supplier_current_score(text) volatile;

alter table public.hnm_food_cost_actions drop constraint if exists hnm_food_cost_actions_status_check;
alter table public.hnm_food_cost_actions add constraint hnm_food_cost_actions_status_check check (status in ('PENDING','SUBMITTED'));
create table public.hnm_food_cost_rca_submissions (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  report_id uuid not null unique references public.hnm_food_cost_reports(id) on delete restrict,
  submitted_by uuid not null references auth.users(id) on delete restrict,
  recipient_group text not null check (recipient_group = 'ADMIN_BOD'),
  root_cause text not null,
  corrective_action text not null,
  preventive_action text not null,
  submitted_at timestamptz not null default now()
);
alter table public.hnm_food_cost_rca_submissions enable row level security;
revoke all on public.hnm_food_cost_rca_submissions from public, anon, authenticated;
grant select on public.hnm_food_cost_rca_submissions to authenticated;
create policy food_cost_rca_admin_bod on public.hnm_food_cost_rca_submissions for select to authenticated
  using (public.get_user_role(auth.uid()) = 'ADMIN');

create function public.fn_submit_food_cost_rca(p_key uuid, p_report uuid, p_root text, p_corrective text, p_preventive text)
returns public.hnm_food_cost_rca_submissions language plpgsql security definer set search_path = public, pg_temp as $$
declare item public.hnm_food_cost_rca_submissions; action public.hnm_food_cost_actions;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') <> 'ADMIN' then raise exception 'Chỉ ADMIN được trình RCA/CAPA'; end if;
  if p_key is null or p_report is null or nullif(btrim(p_root),'') is null or nullif(btrim(p_corrective),'') is null or nullif(btrim(p_preventive),'') is null then
    raise exception 'Cần nhập nguyên nhân gốc, hành động khắc phục và phòng ngừa';
  end if;
  perform pg_advisory_xact_lock(20,hashtext(p_key::text));
  select * into item from public.hnm_food_cost_rca_submissions where idempotency_key=p_key;
  if found then
    if item.submitted_by <> auth.uid() or item.report_id <> p_report or item.root_cause <> btrim(p_root) or item.corrective_action <> btrim(p_corrective) or item.preventive_action <> btrim(p_preventive) then
      raise exception 'Khóa chống trùng đã được dùng cho báo cáo khác';
    end if;
    return item;
  end if;
  select * into action from public.hnm_food_cost_actions where report_id=p_report for update;
  if not found or action.status <> 'PENDING' then raise exception 'Yêu cầu RCA/CAPA không tồn tại hoặc đã trình'; end if;
  insert into public.hnm_food_cost_rca_submissions(idempotency_key,report_id,submitted_by,recipient_group,root_cause,corrective_action,preventive_action)
  values(p_key,p_report,auth.uid(),'ADMIN_BOD',btrim(p_root),btrim(p_corrective),btrim(p_preventive)) returning * into item;
  update public.hnm_food_cost_actions set status='SUBMITTED' where report_id=p_report;
  return item;
end $$;
revoke all on function public.fn_submit_food_cost_rca(uuid,uuid,text,text,text) from public, anon;
grant execute on function public.fn_submit_food_cost_rca(uuid,uuid,text,text,text) to authenticated;
notify pgrst, 'reload schema';
