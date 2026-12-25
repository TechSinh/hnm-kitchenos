-- T-0208: sổ số suất bệnh lý theo khoa (anh Sinh duyệt mặc định 2026-12-25). Hoàn tác: docs/rollback/20261225100000_ward_meal_count_log.undo.sql
-- Sổ số suất bệnh lý theo khoa x bữa x mã chế độ; mỗi lần báo thêm/hủy là MỘT dòng delta (chỉ thêm, không sửa).
-- Giờ chốt mặc định 16:30 ngày hôm trước (giờ VN): báo SAU giờ này đánh dấu after_cutoff. Mặc định, chờ anh xác nhận.
-- Ghi chỉ qua fn_report_ward_meal_count (idempotent theo khóa, an toàn khi gọi đồng thời). Không bảng nào có quyền ghi trực tiếp.
begin;

create table if not exists public.hnm_ward_meal_count_log (
  id uuid primary key default gen_random_uuid(),
  order_date date not null,
  department text not null check (btrim(department) <> ''),
  meal_session text not null check (meal_session in ('SESSION_01','SESSION_02','SESSION_03','SESSION_04','SESSION_05','SESSION_06')),
  diet_code text not null check (btrim(diet_code) <> ''),
  delta integer not null check (delta <> 0 and abs(delta) <= 1000),
  after_cutoff boolean not null,
  reported_at timestamptz not null default now(),
  reported_by uuid not null,
  reported_by_name text,
  note text,
  idempotency_key text not null unique check (btrim(idempotency_key) <> '')
);
create index if not exists ix_ward_meal_count_log_key on public.hnm_ward_meal_count_log (order_date, department, meal_session, diet_code);

alter table public.hnm_ward_meal_count_log enable row level security;
revoke all on table public.hnm_ward_meal_count_log from anon, authenticated;
grant select on table public.hnm_ward_meal_count_log to authenticated;
drop policy if exists ward_meal_count_log_read on public.hnm_ward_meal_count_log;
create policy ward_meal_count_log_read on public.hnm_ward_meal_count_log for select to authenticated
  using (public.has_any_role(ARRAY['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','CHEF','BEP','QA','FINANCE','COURIER']));

create or replace function public.fn_ward_meal_cutoff(p_order_date date)
returns timestamptz language sql immutable set search_path = public, pg_temp
as $$ select ((p_order_date - 1)::timestamp + time '16:30') at time zone 'Asia/Ho_Chi_Minh' $$;
revoke all on function public.fn_ward_meal_cutoff(date) from public, anon;
grant execute on function public.fn_ward_meal_cutoff(date) to authenticated;

create or replace function public.fn_report_ward_meal_count(
  p_order_date date, p_department text, p_meal_session text, p_diet_code text,
  p_delta integer, p_note text, p_idempotency_key text)
returns uuid language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  v_id uuid; v_total bigint; v_name text;
  v_dept text := btrim(coalesce(p_department, '')); v_diet text := upper(btrim(coalesce(p_diet_code, '')));
  v_key text := btrim(coalesce(p_idempotency_key, ''));
begin
  if auth.uid() is null or not public.has_any_role(ARRAY['ADMIN','QUẢN TRỊ VIÊN','MANAGER','CHUTICH','CHEF','BEP','QA']) then
    raise exception 'Không có quyền ghi số suất' using errcode = '42501';
  end if;
  if v_key = '' or p_order_date is null or v_dept = '' or v_diet = '' or p_delta is null or p_delta = 0 or abs(p_delta) > 1000 then
    raise exception 'Thiếu hoặc sai dữ liệu số suất' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('ward_meal_key:' || v_key));
  select id into v_id from public.hnm_ward_meal_count_log where idempotency_key = v_key;
  if v_id is not null then return v_id; end if;
  perform pg_advisory_xact_lock(hashtext('ward_meal_combo:' || p_order_date || '|' || v_dept || '|' || p_meal_session || '|' || v_diet));
  select coalesce(sum(delta), 0) into v_total from public.hnm_ward_meal_count_log
    where order_date = p_order_date and department = v_dept and meal_session = p_meal_session and diet_code = v_diet;
  if v_total + p_delta < 0 then
    raise exception 'Hủy quá số suất đang có (% suất)', v_total using errcode = '22023';
  end if;
  v_name := coalesce((select full_name from public.hnm_staff_profiles where user_id = auth.uid() limit 1),
                     (select email from auth.users where id = auth.uid()));
  insert into public.hnm_ward_meal_count_log(order_date, department, meal_session, diet_code, delta, after_cutoff, reported_by, reported_by_name, note, idempotency_key)
    values (p_order_date, v_dept, p_meal_session, v_diet, p_delta, now() > public.fn_ward_meal_cutoff(p_order_date), auth.uid(), v_name, nullif(btrim(p_note), ''), v_key)
    returning id into v_id;
  return v_id;
end $$;
revoke all on function public.fn_report_ward_meal_count(date, text, text, text, integer, text, text) from public, anon;
grant execute on function public.fn_report_ward_meal_count(date, text, text, text, integer, text, text) to authenticated;

create or replace view public.v_ward_meal_totals with (security_invoker = true) as
  select order_date, department, meal_session, diet_code,
         sum(delta)::int as qty,
         coalesce(sum(delta) filter (where after_cutoff), 0)::int as qty_after_cutoff,
         (count(*) filter (where after_cutoff))::int as changes_after_cutoff
  from public.hnm_ward_meal_count_log
  group by order_date, department, meal_session, diet_code;
revoke all on public.v_ward_meal_totals from anon;
grant select on public.v_ward_meal_totals to authenticated;

commit;
