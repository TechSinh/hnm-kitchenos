create table public.hnm_supplier_ncr (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  created_by uuid not null references auth.users(id) on delete restrict,
  supplier_id text not null,
  report_code text not null,
  incident_date date not null,
  created_at timestamptz not null default clock_timestamp(),
  unique(supplier_id, report_code)
);
create table public.hnm_supplier_assessments (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  created_by uuid not null references auth.users(id) on delete restrict,
  supplier_id text not null,
  period_start date not null,
  period_end date not null,
  quality numeric not null check (quality between 0 and 40),
  delivery numeric not null check (delivery between 0 and 30),
  cooperation numeric not null check (cooperation between 0 and 20),
  created_at timestamptz not null default clock_timestamp(),
  check (period_end >= period_start)
);
alter table public.hnm_supplier_ncr enable row level security;
alter table public.hnm_supplier_assessments enable row level security;
revoke all on public.hnm_supplier_ncr, public.hnm_supplier_assessments from public, anon, authenticated;
grant select on public.hnm_supplier_ncr, public.hnm_supplier_assessments to authenticated;
create policy supplier_ncr_read on public.hnm_supplier_ncr for select to authenticated using (public.get_user_role(auth.uid()) in ('ADMIN','QA'));
create policy supplier_assessments_read on public.hnm_supplier_assessments for select to authenticated using (public.get_user_role(auth.uid()) in ('ADMIN','QA'));

create function public.fn_supplier_current_score(p_supplier text)
returns table(total_score numeric, grade text, ncr_count bigint)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN','QA') then raise exception 'Không có quyền xem đánh giá NCC'; end if;
  return query select score.total, case when score.total >= 85 then 'HANG_A' when score.total >= 70 then 'HANG_B' when score.total >= 50 then 'HANG_C' else 'HANG_D' end, score.n
  from (
    select a.quality + a.delivery + a.cooperation + greatest(0::numeric, 10 - 5 * count(n.id)) as total, count(n.id) as n
    from public.hnm_supplier_assessments a
    left join public.hnm_supplier_ncr n on n.supplier_id = a.supplier_id and n.incident_date between a.period_start and a.period_end
    where a.id = (select id from public.hnm_supplier_assessments where supplier_id = p_supplier order by created_at desc, id desc limit 1)
    group by a.id
  ) score;
end
$$;
revoke all on function public.fn_supplier_current_score(text) from public, anon;
grant execute on function public.fn_supplier_current_score(text) to authenticated;

create function public.fn_record_supplier_ncr(p_key uuid, p_supplier text, p_code text, p_date date)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare existing public.hnm_supplier_ncr; result uuid;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN','QA') then raise exception 'Không có quyền ghi NCR NCC'; end if;
  if p_key is null or nullif(btrim(p_supplier),'') is null or nullif(btrim(p_code),'') is null or p_date is null or not isfinite(p_date) then raise exception 'Thông tin NCR NCC không hợp lệ'; end if;
  perform pg_advisory_xact_lock(16,hashtext(p_supplier));
  perform pg_advisory_xact_lock(17,hashtext(p_key::text));
  select * into existing from public.hnm_supplier_ncr where idempotency_key=p_key;
  if found then
    if existing.created_by <> auth.uid() or existing.supplier_id <> p_supplier or existing.report_code <> btrim(p_code) or existing.incident_date <> p_date then raise exception 'Khóa chống trùng đã được dùng cho NCR khác'; end if;
    return existing.id;
  end if;
  if not exists (select 1 from public.suppliers where supplier_id::text=p_supplier) then raise exception 'Không tìm thấy NCC'; end if;
  insert into public.hnm_supplier_ncr(idempotency_key,created_by,supplier_id,report_code,incident_date)
  values(p_key,auth.uid(),p_supplier,btrim(p_code),p_date) returning id into result;
  return result;
end $$;

create function public.fn_record_supplier_assessment(p_key uuid, p_supplier text, p_start date, p_end date, p_quality numeric, p_delivery numeric, p_cooperation numeric)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare existing public.hnm_supplier_assessments; result uuid;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') <> 'ADMIN' then raise exception 'Chỉ ADMIN được chấm điểm NCC'; end if;
  if p_key is null or nullif(btrim(p_supplier),'') is null or p_start is null or p_end is null or not isfinite(p_start) or not isfinite(p_end) or p_end < p_start
    or p_quality is null or p_delivery is null or p_cooperation is null or p_quality::text in ('NaN','Infinity','-Infinity')
    or p_delivery::text in ('NaN','Infinity','-Infinity') or p_cooperation::text in ('NaN','Infinity','-Infinity')
    or p_quality not between 0 and 40 or p_delivery not between 0 and 30 or p_cooperation not between 0 and 20 then raise exception 'Điểm hoặc kỳ đánh giá NCC không hợp lệ'; end if;
  perform pg_advisory_xact_lock(16,hashtext(p_supplier));
  perform pg_advisory_xact_lock(18,hashtext(p_key::text));
  select * into existing from public.hnm_supplier_assessments where idempotency_key=p_key;
  if found then
    if existing.created_by <> auth.uid() or existing.supplier_id <> p_supplier or existing.period_start <> p_start or existing.period_end <> p_end
      or existing.quality <> p_quality or existing.delivery <> p_delivery or existing.cooperation <> p_cooperation then raise exception 'Khóa chống trùng đã được dùng cho đánh giá khác'; end if;
    return existing.id;
  end if;
  if not exists (select 1 from public.suppliers where supplier_id::text=p_supplier) then raise exception 'Không tìm thấy NCC'; end if;
  insert into public.hnm_supplier_assessments(idempotency_key,created_by,supplier_id,period_start,period_end,quality,delivery,cooperation)
  values(p_key,auth.uid(),p_supplier,p_start,p_end,p_quality,p_delivery,p_cooperation) returning id into result;
  return result;
end $$;

create function public.fn_supplier_po_guard() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare current_grade text; supplier text;
begin
  supplier := new.supplier_id::text;
  if supplier is null then return new; end if;
  if tg_op = 'INSERT' or new.status in ('SENT','ISSUED') then
    perform pg_advisory_xact_lock(16,hashtext(supplier));
    select grade into current_grade from public.fn_supplier_current_score(supplier);
    if current_grade = 'HANG_D' then raise exception 'NCC hạng D bị khóa tạo hoặc phát hành PO'; end if;
  end if;
  return new;
end $$;
create trigger supplier_po_guard before insert or update of status,supplier_id on public.purchase_orders for each row execute function public.fn_supplier_po_guard();
revoke all on function public.fn_record_supplier_ncr(uuid,text,text,date) from public, anon;
revoke all on function public.fn_record_supplier_assessment(uuid,text,date,date,numeric,numeric,numeric) from public, anon;
grant execute on function public.fn_record_supplier_ncr(uuid,text,text,date), public.fn_record_supplier_assessment(uuid,text,date,date,numeric,numeric,numeric) to authenticated;
notify pgrst, 'reload schema';
