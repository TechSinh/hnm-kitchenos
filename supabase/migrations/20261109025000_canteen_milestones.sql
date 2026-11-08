create table public.hnm_canteen_milestones (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  shift_date date not null,
  milestone integer not null check (milestone between 1 and 15),
  completed_at timestamptz not null default clock_timestamp(),
  created_by uuid not null references auth.users(id) on delete restrict,
  unique(shift_date,milestone)
);
alter table public.hnm_canteen_milestones enable row level security;
revoke all on public.hnm_canteen_milestones from public, anon, authenticated;
grant select on public.hnm_canteen_milestones to authenticated;
create policy canteen_milestones_read on public.hnm_canteen_milestones for select to authenticated
  using (public.get_user_role(auth.uid()) in ('ADMIN','CHEF','QA'));
create function public.fn_complete_canteen_milestone(p_key uuid,p_date date,p_milestone integer)
returns public.hnm_canteen_milestones language plpgsql security definer set search_path=public,pg_temp as $$
declare item public.hnm_canteen_milestones;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','CHEF') then raise exception 'Không có quyền ghi tiến độ ca'; end if;
  if p_key is null or p_date is null or not isfinite(p_date) or p_milestone is null or p_milestone not between 1 and 15
    or p_date <> (clock_timestamp() at time zone 'Asia/Ho_Chi_Minh')::date then raise exception 'Chỉ ghi mốc hợp lệ của ngày hiện tại'; end if;
  perform pg_advisory_xact_lock(27,hashtext(p_key::text));
  select * into item from public.hnm_canteen_milestones where idempotency_key=p_key;
  if found then
    if item.created_by <> auth.uid() or item.shift_date <> p_date or item.milestone <> p_milestone then raise exception 'Khóa chống trùng đã được dùng cho mốc khác'; end if;
    return item;
  end if;
  insert into public.hnm_canteen_milestones(idempotency_key,shift_date,milestone,created_by) values(p_key,p_date,p_milestone,auth.uid()) returning * into item;
  return item;
end $$;
revoke all on function public.fn_complete_canteen_milestone(uuid,date,integer) from public, anon;
grant execute on function public.fn_complete_canteen_milestone(uuid,date,integer) to authenticated;
notify pgrst, 'reload schema';
