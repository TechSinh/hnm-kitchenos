-- T-0005: hnm_approval_requests chuyên nghiệp hoá.
-- Hiện trạng production (đo 2026-12-12): bảng 0 dòng, 7 cột; giao diện lại ghi các cột không tồn tại
-- (request_type, description, created_by, approved_by) nên tạo đề xuất đang lỗi.
-- Thay đổi: thêm cột còn thiếu, ràng buộc trạng thái/số tiền, thu hồi quyền ghi trực tiếp,
-- chỉ cho ghi qua 2 RPC idempotent có kiểm role.
-- Role duyệt (khớp user_roles thật): ADMIN, MANAGER, FINANCE, KETOAN.
-- Từ vựng trạng thái giữ như giao diện: Pending / Approved / Rejected.
-- Bảng đang rỗng nên đổi default/ràng buộc không ảnh hưởng dữ liệu; nếu có dòng ngoài dự kiến, migration dừng.

do $$
begin
  if exists (select 1 from public.hnm_approval_requests) then
    raise exception 'hnm_approval_requests có dữ liệu; cần rà lại trạng thái cũ trước khi áp dụng migration này';
  end if;
end;
$$;

alter table public.hnm_approval_requests
  add column if not exists request_type    text not null default 'Chi phí',
  add column if not exists description     text,
  add column if not exists created_by      uuid default auth.uid(),
  add column if not exists approved_by     uuid,
  add column if not exists decided_at      timestamptz,
  add column if not exists decision_note   text,
  add column if not exists idempotency_key text,
  add column if not exists updated_at      timestamptz not null default now();

alter table public.hnm_approval_requests alter column status set default 'Pending';
alter table public.hnm_approval_requests alter column amount set not null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'hnm_approval_requests_status_chk') then
    alter table public.hnm_approval_requests
      add constraint hnm_approval_requests_status_chk check (status in ('Pending', 'Approved', 'Rejected'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'hnm_approval_requests_amount_chk') then
    alter table public.hnm_approval_requests
      add constraint hnm_approval_requests_amount_chk check (amount >= 0);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'hnm_approval_requests_decision_chk') then
    alter table public.hnm_approval_requests
      add constraint hnm_approval_requests_decision_chk check (
        (status = 'Pending' and approved_by is null and decided_at is null)
        or (status in ('Approved', 'Rejected') and decided_at is not null)
      );
  end if;
end;
$$;

create unique index if not exists hnm_approval_requests_code_uidx
  on public.hnm_approval_requests (request_code);
create unique index if not exists hnm_approval_requests_idem_uidx
  on public.hnm_approval_requests (created_by, idempotency_key) where idempotency_key is not null;

create sequence if not exists public.hnm_approval_request_seq;

-- Quyền bảng: bỏ ghi trực tiếp, TRUNCATE/TRIGGER/REFERENCES của authenticated; chỉ còn SELECT qua RLS.
revoke all on table public.hnm_approval_requests from public, anon, authenticated;
grant select on table public.hnm_approval_requests to authenticated;
revoke all on sequence public.hnm_approval_request_seq from public, anon, authenticated;

alter table public.hnm_approval_requests enable row level security;

drop policy if exists rbac_hnm_approval_requests_read   on public.hnm_approval_requests;
drop policy if exists rbac_hnm_approval_requests_insert on public.hnm_approval_requests;
drop policy if exists rbac_hnm_approval_requests_manage on public.hnm_approval_requests;
drop policy if exists rbac_hnm_approval_requests_delete on public.hnm_approval_requests;
drop policy if exists hnm_approval_requests_select       on public.hnm_approval_requests;

-- Xem: người duyệt thấy tất cả; người khác chỉ thấy đề xuất của mình. Không có policy ghi: chỉ RPC ghi.
create policy hnm_approval_requests_select on public.hnm_approval_requests
  for select to authenticated
  using (
    public.has_any_role(array['ADMIN', 'MANAGER', 'FINANCE', 'KETOAN'])
    or created_by = auth.uid()
  );

-- ---------------------------------------------------------------------------
-- RPC tạo đề xuất. Khoá idempotency bắt buộc; cùng khoá + cùng người -> trả đề xuất cũ.
-- ---------------------------------------------------------------------------
create or replace function public.fn_create_approval_request(
  p_title text,
  p_request_type text,
  p_amount numeric,
  p_description text,
  p_idempotency_key text
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.hnm_approval_requests%rowtype;
begin
  if v_uid is null then
    raise exception 'Unauthorized';
  end if;
  if p_idempotency_key is null or length(trim(p_idempotency_key)) = 0 then
    raise exception 'Thiếu khoá idempotency';
  end if;
  if length(trim(coalesce(p_title, ''))) = 0 then
    raise exception 'Vui lòng nhập tiêu đề';
  end if;
  if p_amount is null or p_amount < 0 then
    raise exception 'Số tiền không hợp lệ';
  end if;

  insert into public.hnm_approval_requests
    (request_code, title, request_type, amount, description, status, created_by, idempotency_key)
  values (
    'DX-' || to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYYY') || '-' ||
      lpad(nextval('public.hnm_approval_request_seq')::text, 4, '0'),
    trim(p_title), coalesce(nullif(trim(p_request_type), ''), 'Chi phí'), p_amount,
    p_description, 'Pending', v_uid, trim(p_idempotency_key)
  )
  on conflict (created_by, idempotency_key) where idempotency_key is not null do nothing
  returning * into v_row;

  if v_row.id is null then
    select * into v_row
    from public.hnm_approval_requests
    where created_by = v_uid and idempotency_key = trim(p_idempotency_key);
    if v_row.title <> trim(p_title) or v_row.amount <> p_amount then
      raise exception 'Khoá idempotency % đã dùng cho một yêu cầu khác nội dung', p_idempotency_key
        using errcode = '22023';
    end if;
    return jsonb_build_object('success', true, 'id', v_row.id, 'request_code', v_row.request_code, 'idempotent_replay', true);
  end if;

  return jsonb_build_object('success', true, 'id', v_row.id, 'request_code', v_row.request_code);
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC duyệt/từ chối. Tự idempotent theo trạng thái: khoá dòng, chỉ chuyển từ Pending một lần.
-- Gọi lại cùng quyết định -> trả "already_decided"; quyết định ngược lại -> từ chối.
-- ---------------------------------------------------------------------------
create or replace function public.fn_decide_approval(
  p_id uuid,
  p_decision text,
  p_note text default null
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.hnm_approval_requests%rowtype;
begin
  if v_uid is null then
    raise exception 'Unauthorized';
  end if;
  if not public.has_any_role(array['ADMIN', 'MANAGER', 'FINANCE', 'KETOAN']) then
    raise exception 'Không có quyền duyệt đề xuất' using errcode = '42501';
  end if;
  if p_decision not in ('Approved', 'Rejected') then
    raise exception 'Quyết định phải là Approved hoặc Rejected';
  end if;
  if p_decision = 'Rejected' and length(trim(coalesce(p_note, ''))) = 0 then
    raise exception 'Vui lòng nhập lý do từ chối';
  end if;

  select * into v_row from public.hnm_approval_requests where id = p_id for update;
  if not found then
    raise exception 'Không tìm thấy đề xuất';
  end if;

  if v_row.status <> 'Pending' then
    if v_row.status = p_decision then
      return jsonb_build_object('success', true, 'already_decided', true, 'status', v_row.status);
    end if;
    raise exception 'Đề xuất đã được xử lý (%), không thể đổi quyết định', v_row.status;
  end if;

  update public.hnm_approval_requests
     set status = p_decision, approved_by = v_uid, decided_at = now(),
         decision_note = nullif(trim(coalesce(p_note, '')), ''), updated_at = now()
   where id = p_id;

  return jsonb_build_object('success', true, 'status', p_decision);
end;
$$;

revoke all on function public.fn_create_approval_request(text, text, numeric, text, text) from public, anon;
grant execute on function public.fn_create_approval_request(text, text, numeric, text, text) to authenticated;
revoke all on function public.fn_decide_approval(uuid, text, text) from public, anon;
grant execute on function public.fn_decide_approval(uuid, text, text) to authenticated;
