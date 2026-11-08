alter table public.waste_records add column archived_at timestamptz;

create table public.hnm_waste_archive_log (
  waste_id uuid primary key references public.waste_records(id) on delete restrict,
  archived_by uuid not null references auth.users(id) on delete restrict,
  reason text not null,
  archived_at timestamptz not null default clock_timestamp()
);
alter table public.hnm_waste_archive_log enable row level security;
revoke all on public.hnm_waste_archive_log from public, anon, authenticated;
grant select on public.hnm_waste_archive_log to authenticated;
create policy waste_archive_log_read on public.hnm_waste_archive_log for select to authenticated
  using (public.get_user_role(auth.uid()) in ('ADMIN','CHEF','QA'));

drop policy if exists waste_authenticated on public.waste_records;
drop policy if exists kitchen_write on public.waste_records;
create policy waste_read on public.waste_records for select to authenticated using (true);
create policy waste_create on public.waste_records for insert to authenticated
  with check (public.get_user_role(auth.uid()) in ('ADMIN','CHEF','QA')
    and created_by = auth.uid() and archived_at is null);
revoke update, delete on public.waste_records from public, anon, authenticated;

create function public.fn_archive_waste(p_id uuid, p_reason text)
returns public.waste_records language plpgsql security definer set search_path = public, pg_temp as $$
declare item public.waste_records; previous public.hnm_waste_archive_log;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN','CHEF','QA') then
    raise exception 'Không có quyền lưu trữ hao hụt';
  end if;
  if p_id is null or p_reason is null or length(btrim(p_reason)) not between 1 and 2000 then
    raise exception 'Cần mã hao hụt và lý do lưu trữ hợp lệ';
  end if;
  select * into item from public.waste_records where id = p_id for update;
  if not found then raise exception 'Không tìm thấy bản ghi hao hụt'; end if;
  if item.archived_at is not null then
    select * into previous from public.hnm_waste_archive_log where waste_id = p_id;
    if not found or previous.archived_by is distinct from auth.uid() or previous.reason is distinct from btrim(p_reason) then
      raise exception 'Hao hụt đã được lưu trữ với yêu cầu khác';
    end if;
    return item;
  end if;
  update public.waste_records set archived_at = clock_timestamp() where id = p_id returning * into item;
  insert into public.hnm_waste_archive_log(waste_id,archived_by,reason,archived_at)
    values(p_id,auth.uid(),btrim(p_reason),item.archived_at);
  return item;
end $$;
revoke all on function public.fn_archive_waste(uuid,text) from public, anon;
grant execute on function public.fn_archive_waste(uuid,text) to authenticated;

create or replace function public.fn_management_waste_summary(p_start date, p_end date)
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp as $$
declare result jsonb;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') <> 'ADMIN' then
    raise exception 'Chỉ ADMIN được xem tổng hợp hao hụt';
  end if;
  if p_start is null or p_end is null or not isfinite(p_start) or not isfinite(p_end)
    or p_end < p_start or p_end - p_start > 30 then
    raise exception 'Khoảng báo cáo không hợp lệ';
  end if;
  select jsonb_build_object(
    'total_records', count(*),
    'converted_records', count(*) filter (where unit_key in ('kg','g') and quantity > 0 and quantity::text not in ('NaN','Infinity','-Infinity')),
    'excluded_records', count(*) filter (where unit_key not in ('kg','g') or unit_key is null or quantity is null or quantity <= 0 or quantity::text in ('NaN','Infinity','-Infinity')),
    'converted_kg', coalesce(sum(case when quantity > 0 and quantity::text not in ('NaN','Infinity','-Infinity') and unit_key = 'kg' then quantity
      when quantity > 0 and quantity::text not in ('NaN','Infinity','-Infinity') and unit_key = 'g' then quantity / 1000 else 0 end), 0)
  ) into result
  from (select quantity, lower(btrim(unit)) as unit_key from public.waste_records
    where record_date between p_start and p_end and archived_at is null) records;
  return result;
end $$;
notify pgrst, 'reload schema';
