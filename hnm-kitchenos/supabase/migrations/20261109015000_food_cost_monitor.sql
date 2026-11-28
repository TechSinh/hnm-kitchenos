create table public.hnm_food_cost_reports (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  created_by uuid not null references auth.users(id) on delete restrict,
  kitchen text not null,
  report_date date not null,
  actual_cost numeric not null,
  revenue numeric not null,
  food_cost_percent numeric not null,
  status text not null check (status in ('SAFE','WARNING','CRITICAL_VIOLATION')),
  created_at timestamptz not null default now()
);
create table public.hnm_food_cost_actions (
  report_id uuid primary key references public.hnm_food_cost_reports(id) on delete restrict,
  action_type text not null check (action_type = 'RCA_CAPA_CEO'),
  status text not null check (status = 'PENDING'),
  created_at timestamptz not null default now()
);
alter table public.hnm_food_cost_reports enable row level security;
alter table public.hnm_food_cost_actions enable row level security;
revoke all on public.hnm_food_cost_reports, public.hnm_food_cost_actions from public, anon, authenticated;
grant select on public.hnm_food_cost_reports, public.hnm_food_cost_actions to authenticated;
create policy food_cost_reports_read on public.hnm_food_cost_reports for select to authenticated using (public.get_user_role(auth.uid()) = 'ADMIN');
create policy food_cost_actions_read on public.hnm_food_cost_actions for select to authenticated using (public.get_user_role(auth.uid()) = 'ADMIN');

create function public.fn_list_food_cost_reports()
returns table(id uuid, kitchen text, report_date date, actual_cost text, revenue text, status text)
language sql stable security invoker set search_path = public, pg_temp as $$
  select r.id,r.kitchen,r.report_date,r.actual_cost::text,r.revenue::text,r.status
  from public.hnm_food_cost_reports r order by r.created_at desc limit 100;
$$;
revoke all on function public.fn_list_food_cost_reports() from public, anon;
grant execute on function public.fn_list_food_cost_reports() to authenticated;

create function public.fn_record_food_cost_report(p_key uuid, p_kitchen text, p_date date, p_cost numeric, p_revenue numeric)
returns public.hnm_food_cost_reports language plpgsql security definer set search_path = public, pg_temp as $$
declare result public.hnm_food_cost_reports; ratio numeric; classification text;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') <> 'ADMIN' then raise exception 'Chỉ ADMIN được ghi báo cáo Food Cost'; end if;
  if p_key is null or nullif(btrim(p_kitchen),'') is null or p_date is null or not isfinite(p_date)
    or p_cost is null or p_revenue is null or p_cost::text in ('NaN','Infinity','-Infinity') or p_revenue::text in ('NaN','Infinity','-Infinity')
    or p_cost < 0 or p_revenue <= 0 or p_cost >= 1000000000000 or p_revenue >= 1000000000000
    or scale(p_cost) > 8 or scale(p_revenue) > 8 then raise exception 'Chi phí hoặc doanh thu không hợp lệ'; end if;
  perform pg_advisory_xact_lock(15,hashtext(p_key::text));
  select * into result from public.hnm_food_cost_reports where idempotency_key=p_key;
  if found then
    if result.created_by <> auth.uid() or result.kitchen <> btrim(p_kitchen) or result.report_date <> p_date or result.actual_cost <> p_cost or result.revenue <> p_revenue then
      raise exception 'Khóa chống trùng đã được dùng cho báo cáo khác';
    end if;
    return result;
  end if;
  ratio := p_cost / p_revenue * 100;
  classification := case when p_cost * 100 >= p_revenue * 73 then 'CRITICAL_VIOLATION' when p_cost * 100 >= p_revenue * 68 then 'WARNING' else 'SAFE' end;
  insert into public.hnm_food_cost_reports(idempotency_key,created_by,kitchen,report_date,actual_cost,revenue,food_cost_percent,status)
  values(p_key,auth.uid(),btrim(p_kitchen),p_date,p_cost,p_revenue,ratio,classification) returning * into result;
  if classification = 'CRITICAL_VIOLATION' then
    insert into public.hnm_food_cost_actions(report_id,action_type,status) values(result.id,'RCA_CAPA_CEO','PENDING');
  end if;
  return result;
end $$;
revoke all on function public.fn_record_food_cost_report(uuid,text,date,numeric,numeric) from public, anon;
grant execute on function public.fn_record_food_cost_report(uuid,text,date,numeric,numeric) to authenticated;
notify pgrst, 'reload schema';
