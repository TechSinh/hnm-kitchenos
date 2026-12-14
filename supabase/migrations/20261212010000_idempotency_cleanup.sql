-- T-0003: dọn bản ghi cũ của hnm_rpc_idempotency (mặc định giữ 30 ngày).
-- Chỉ tạo hàm; KHÔNG tạo lịch (pg_cron chưa cài trên production). Gọi bằng service_role hoặc SQL Editor.
-- Xoá theo lô để không giữ khoá lâu. Giữ tối thiểu 1 ngày để không xoá khoá của request còn đang thử lại
-- (outbox POS offline có thể gửi lại sau nhiều giờ).

create or replace function public.fn_cleanup_rpc_idempotency(
  p_retention_days integer default 30,
  p_batch_size integer default 5000
) returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_deleted integer;
begin
  if p_retention_days is null or p_retention_days < 1 then
    raise exception 'p_retention_days phải >= 1';
  end if;
  if p_batch_size is null or p_batch_size < 1 then
    raise exception 'p_batch_size phải >= 1';
  end if;

  with doomed as (
    select ctid
    from public.hnm_rpc_idempotency
    where created_at < now() - make_interval(days => p_retention_days)
    limit p_batch_size
    for update skip locked
  )
  delete from public.hnm_rpc_idempotency t
  using doomed
  where t.ctid = doomed.ctid;

  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function public.fn_cleanup_rpc_idempotency(integer, integer) from public, anon, authenticated;
grant execute on function public.fn_cleanup_rpc_idempotency(integer, integer) to service_role;
