alter table public.hnm_training_catalog
  add column revision integer not null default 1,
  add column archived_at timestamptz;

create table public.hnm_training_catalog_changes (
  idempotency_key uuid primary key,
  item_id uuid not null references public.hnm_training_catalog(id) on delete restrict,
  actor_id uuid not null references auth.users(id) on delete restrict,
  request jsonb not null,
  result jsonb not null,
  created_at timestamptz not null default clock_timestamp()
);
alter table public.hnm_training_catalog_changes enable row level security;
revoke all on public.hnm_training_catalog_changes from public, anon, authenticated;

create function public.fn_manage_training_catalog(
  p_key uuid, p_id uuid, p_revision integer, p_title text, p_description text, p_archive boolean
)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  item public.hnm_training_catalog;
  previous public.hnm_training_catalog_changes;
  request jsonb;
  result jsonb;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'QA') then
    raise exception 'Chỉ ADMIN hoặc QA được quản lý danh mục đào tạo';
  end if;
  if p_key is null or p_id is null or p_revision is null or p_revision < 1
    or p_archive is null or p_title is null or p_description is null
    or length(btrim(p_title)) not between 1 and 200
    or length(btrim(p_description)) not between 1 and 4000 then
    raise exception 'Thông tin danh mục đào tạo không hợp lệ';
  end if;
  request := jsonb_build_object('id', p_id, 'revision', p_revision, 'title', btrim(p_title),
    'description', btrim(p_description), 'archive', p_archive);
  perform pg_advisory_xact_lock(36, hashtext(p_key::text));
  select * into previous from public.hnm_training_catalog_changes where idempotency_key = p_key;
  if found then
    if previous.actor_id <> auth.uid() or previous.request <> request then
      raise exception 'Khóa chống trùng đã được dùng cho thay đổi khác';
    end if;
    return previous.result;
  end if;
  select * into item from public.hnm_training_catalog where id = p_id for update;
  if not found then raise exception 'Không tìm thấy danh mục đào tạo'; end if;
  if item.revision <> p_revision or item.archived_at is not null then
    raise exception 'Danh mục đã thay đổi hoặc đã lưu trữ; tải lại trước khi sửa';
  end if;
  update public.hnm_training_catalog
    set title = btrim(p_title), description = btrim(p_description),
        revision = revision + 1,
        archived_at = case when p_archive then clock_timestamp() else null end
    where id = p_id returning * into item;
  result := to_jsonb(item);
  insert into public.hnm_training_catalog_changes(idempotency_key, item_id, actor_id, request, result)
    values(p_key, p_id, auth.uid(), request, result);
  return result;
end $$;

revoke all on function public.fn_manage_training_catalog(uuid, uuid, integer, text, text, boolean) from public, anon;
grant execute on function public.fn_manage_training_catalog(uuid, uuid, integer, text, text, boolean) to authenticated;
notify pgrst, 'reload schema';
