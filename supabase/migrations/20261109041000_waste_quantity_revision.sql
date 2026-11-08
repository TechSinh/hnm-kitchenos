alter table public.waste_records add column revision integer not null default 1;

create table public.hnm_waste_revisions (
  idempotency_key uuid primary key,
  waste_id uuid not null references public.waste_records(id) on delete restrict,
  created_by uuid not null references auth.users(id) on delete restrict,
  expected_revision integer not null,
  requested_quantity numeric not null,
  reason text not null,
  before_data jsonb not null,
  after_data jsonb not null,
  created_at timestamptz not null default clock_timestamp()
);
alter table public.hnm_waste_revisions enable row level security;
revoke all on public.hnm_waste_revisions from public, anon, authenticated;
grant select on public.hnm_waste_revisions to authenticated;
create policy waste_revision_read on public.hnm_waste_revisions for select to authenticated
  using (public.get_user_role(auth.uid()) in ('ADMIN','CHEF','QA'));

create function public.fn_revise_waste_quantity(
  p_key uuid, p_id uuid, p_revision integer, p_quantity numeric, p_reason text
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare item public.waste_records; previous public.hnm_waste_revisions;
  before_value jsonb; after_value jsonb;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN','CHEF','QA') then
    raise exception 'Không có quyền sửa hao hụt';
  end if;
  if p_key is null or p_id is null or p_revision is null or p_revision < 1
    or p_quantity is null or p_quantity::text in ('NaN','Infinity','-Infinity')
    or p_quantity <= 0 or p_quantity >= 100000000000 or trunc(p_quantity,3) <> p_quantity
    or p_reason is null or length(btrim(p_reason)) not between 1 and 2000 then
    raise exception 'Số lượng hoặc lý do điều chỉnh hao hụt không hợp lệ';
  end if;
  perform pg_advisory_xact_lock(41, hashtext(p_key::text));
  select * into previous from public.hnm_waste_revisions where idempotency_key = p_key;
  if found then
    if previous.created_by is distinct from auth.uid() or previous.waste_id is distinct from p_id
      or previous.expected_revision is distinct from p_revision or previous.requested_quantity is distinct from p_quantity
      or previous.reason is distinct from btrim(p_reason) then
      raise exception 'Khóa chống trùng đã được dùng cho yêu cầu khác';
    end if;
    return previous.after_data;
  end if;
  select * into item from public.waste_records where id = p_id for update;
  if not found or item.archived_at is not null or item.revision <> p_revision then
    raise exception 'Hao hụt đã thay đổi hoặc đã lưu trữ; tải lại trước khi sửa';
  end if;
  if item.quantity is null or item.quantity <= 0 or item.quantity::text in ('NaN','Infinity','-Infinity')
    or (item.estimated_loss_value is not null and (item.estimated_loss_value < 0
      or item.estimated_loss_value::text in ('NaN','Infinity','-Infinity'))) then
    raise exception 'Số liệu hao hụt gốc không hợp lệ; cần đối soát';
  end if;
  before_value := to_jsonb(item);
  update public.waste_records set
    estimated_loss_value = case when item.estimated_loss_value is null then null
      else round(item.estimated_loss_value * p_quantity / item.quantity, 2) end,
    quantity = p_quantity, revision = revision + 1
    where id = p_id returning * into item;
  after_value := to_jsonb(item);
  insert into public.hnm_waste_revisions(idempotency_key,waste_id,created_by,expected_revision,requested_quantity,reason,before_data,after_data)
    values(p_key,p_id,auth.uid(),p_revision,p_quantity,btrim(p_reason),before_value,after_value);
  return after_value;
end $$;
revoke all on function public.fn_revise_waste_quantity(uuid,uuid,integer,numeric,text) from public, anon;
grant execute on function public.fn_revise_waste_quantity(uuid,uuid,integer,numeric,text) to authenticated;
notify pgrst, 'reload schema';
