-- PIN bếp / giao hàng: xác thực phía server + khoá bảng hnm_kitchen_staff_accounts
-- + verify_and_confirm_ward_handover kiểm token ca ở server.
-- KẾ HOẠCH: docs/KE_HOACH_PIN.md. CHƯA áp production. Hoàn tác: docs/rollback/20261216080000_staff_account_pin_rpc.undo.sql
-- LƯU Ý TRIỂN KHAI: client mới và migration này phải lên cùng lúc (client cũ đọc/ghi bảng trực tiếp sẽ báo 403;
-- client mới gọi RPC chưa có sẽ lỗi). Áp ngoài giờ giao hàng; mọi người đăng nhập lại ca một lần.
-- Cần pgcrypto (schema extensions): production đã có (pg_extension, 2026-12-16).

alter table public.hnm_kitchen_staff_accounts
  add column if not exists pin_hash text,
  add column if not exists failed_attempts integer not null default 0,
  add column if not exists locked_until timestamptz;

-- ===== Hàm nội bộ (không cho client gọi trực tiếp) =====
create or replace function public._staff_code_ok(p_kind text, p_code text)
returns boolean language sql immutable set search_path = public
as $$ select case p_kind
  when 'DELIVERY' then p_code ~ '^GNBL(0[1-9]|10)$'
  when 'KITCHEN' then p_code ~ '^(NV)?BBL(0[1-9]|10)$'
  else false end $$;

-- Mật khẩu đúng? pin_hash (bcrypt) ưu tiên; chưa có thì so SHA-256 cũ do trình duyệt từng tính (cùng chuỗi muối).
create or replace function public._staff_pw_ok(p_kind text, p_code text, p_pass text, p_pin_hash text, p_legacy text)
returns boolean language plpgsql stable set search_path = public, extensions
as $$
begin
  if p_pin_hash is not null then return p_pin_hash = crypt(p_pass, p_pin_hash); end if;
  return coalesce(p_legacy, '') = encode(digest(
    p_code || '::' || case p_kind when 'DELIVERY' then 'HNM_DELIVERY_B1' else 'HNM_B1' end || '::' || p_pass,
    'sha256'), 'hex');
end $$;

-- Ghi 1 lần sai; đủ 5 lần thì khoá 15 phút. Trả JSON lỗi (không raise để lần sai được lưu).
create or replace function public._staff_fail(p_code text, p_attempts integer, p_reason text)
returns jsonb language plpgsql set search_path = public
as $$
declare v_n integer := coalesce(p_attempts, 0) + 1;
begin
  if v_n >= 5 then
    update public.hnm_kitchen_staff_accounts set failed_attempts = 0, locked_until = now() + interval '15 minutes'
     where staff_code = p_code;
    return jsonb_build_object('ok', false, 'code', 'LOCKED', 'locked_until', now() + interval '15 minutes');
  end if;
  update public.hnm_kitchen_staff_accounts set failed_attempts = v_n where staff_code = p_code;
  return jsonb_build_object('ok', false, 'code', p_reason, 'attempts_left', 5 - v_n);
end $$;

-- Token ca còn đúng? (không xét TTL 12 giờ: TTL chỉ dùng để phát hiện tranh ca khi đăng nhập)
create or replace function public._staff_session_valid(p_code text, p_token text)
returns boolean language sql stable security definer set search_path = public
as $$ select p_token is not null and exists (
  select 1 from public.hnm_kitchen_staff_accounts
   where staff_code = upper(btrim(coalesce(p_code, ''))) and active_session_token = p_token) $$;

-- ===== RPC cho client =====
create or replace function public.fn_staff_login(
  p_kind text, p_code text, p_phone text, p_password text,
  p_device text default null, p_force boolean default false, p_current_token text default null)
returns jsonb language plpgsql security definer set search_path = public, extensions
as $$
declare
  v_kind text := upper(btrim(coalesce(p_kind, '')));
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_pass text := btrim(coalesce(p_password, ''));
  v_token text := gen_random_uuid()::text;
  r public.hnm_kitchen_staff_accounts%rowtype;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'code', 'UNAUTHENTICATED'); end if;
  if not public._staff_code_ok(v_kind, v_code) then return jsonb_build_object('ok', false, 'code', 'BAD_CODE'); end if;
  if length(v_phone) < 9 or length(v_pass) < 4 then return jsonb_build_object('ok', false, 'code', 'BAD_INPUT'); end if;

  select * into r from public.hnm_kitchen_staff_accounts where staff_code = v_code for update;
  if not found then
    insert into public.hnm_kitchen_staff_accounts
      (staff_code, phone, password_hash, pin_hash, active_session_token, active_device_label, session_updated_at, updated_at)
    values (v_code, v_phone, '', crypt(v_pass, gen_salt('bf')), v_token, p_device, now(), now());
    return jsonb_build_object('ok', true, 'activated', true, 'session_token', v_token);
  end if;

  if r.locked_until is not null and r.locked_until > now() then
    return jsonb_build_object('ok', false, 'code', 'LOCKED', 'locked_until', r.locked_until);
  end if;
  if regexp_replace(coalesce(r.phone, ''), '\D', '', 'g') <> v_phone then
    return public._staff_fail(v_code, r.failed_attempts, 'PHONE_MISMATCH');
  end if;
  if not public._staff_pw_ok(v_kind, v_code, v_pass, r.pin_hash, r.password_hash) then
    return public._staff_fail(v_code, r.failed_attempts, 'BAD_PASSWORD');
  end if;

  -- Đúng mật khẩu: xoá đếm sai, nâng hash cũ lên bcrypt.
  update public.hnm_kitchen_staff_accounts
     set failed_attempts = 0, locked_until = null, pin_hash = coalesce(pin_hash, crypt(v_pass, gen_salt('bf')))
   where staff_code = v_code;

  if r.active_session_token is not null and r.active_session_token is distinct from p_current_token
     and r.session_updated_at > now() - interval '12 hours' and not coalesce(p_force, false) then
    return jsonb_build_object('ok', false, 'code', 'SESSION_ACTIVE',
      'device', r.active_device_label, 'since', r.session_updated_at);
  end if;

  update public.hnm_kitchen_staff_accounts
     set active_session_token = v_token, active_device_label = p_device, session_updated_at = now(), updated_at = now()
   where staff_code = v_code;
  return jsonb_build_object('ok', true, 'activated', false, 'session_token', v_token);
end $$;

create or replace function public.fn_staff_change_password(
  p_kind text, p_code text, p_old text, p_new text, p_phone text default null, p_device text default null)
returns jsonb language plpgsql security definer set search_path = public, extensions
as $$
declare
  v_kind text := upper(btrim(coalesce(p_kind, '')));
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_old text := btrim(coalesce(p_old, ''));
  v_new text := btrim(coalesce(p_new, ''));
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_token text := gen_random_uuid()::text;
  r public.hnm_kitchen_staff_accounts%rowtype;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'code', 'UNAUTHENTICATED'); end if;
  if not public._staff_code_ok(v_kind, v_code) then return jsonb_build_object('ok', false, 'code', 'BAD_CODE'); end if;
  if length(v_new) < 4 then return jsonb_build_object('ok', false, 'code', 'BAD_INPUT'); end if;

  select * into r from public.hnm_kitchen_staff_accounts where staff_code = v_code for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'NOT_ACTIVATED'); end if;
  if r.locked_until is not null and r.locked_until > now() then
    return jsonb_build_object('ok', false, 'code', 'LOCKED', 'locked_until', r.locked_until);
  end if;
  if not public._staff_pw_ok(v_kind, v_code, v_old, r.pin_hash, r.password_hash) then
    return public._staff_fail(v_code, r.failed_attempts, 'BAD_PASSWORD');
  end if;

  update public.hnm_kitchen_staff_accounts
     set pin_hash = crypt(v_new, gen_salt('bf')), failed_attempts = 0, locked_until = null,
         phone = case when length(v_phone) >= 9 then v_phone else phone end,
         active_session_token = v_token, active_device_label = p_device, session_updated_at = now(), updated_at = now()
   where staff_code = v_code;
  return jsonb_build_object('ok', true, 'session_token', v_token);
end $$;

-- Đặt lại mật khẩu: chỉ ADMIN/MANAGER (quyết định nghiệp vụ mặc định an toàn nhất, ghi ở docs/CHO_ANH.md).
create or replace function public.fn_staff_admin_reset_password(p_kind text, p_code text, p_new text)
returns jsonb language plpgsql security definer set search_path = public, extensions
as $$
declare
  v_kind text := upper(btrim(coalesce(p_kind, '')));
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_new text := btrim(coalesce(p_new, ''));
begin
  if not public.has_any_role(array['ADMIN', 'MANAGER']) then return jsonb_build_object('ok', false, 'code', 'FORBIDDEN'); end if;
  if not public._staff_code_ok(v_kind, v_code) then return jsonb_build_object('ok', false, 'code', 'BAD_CODE'); end if;
  if length(v_new) < 4 then return jsonb_build_object('ok', false, 'code', 'BAD_INPUT'); end if;
  update public.hnm_kitchen_staff_accounts
     set pin_hash = crypt(v_new, gen_salt('bf')), failed_attempts = 0, locked_until = null,
         active_session_token = null, active_device_label = null, session_updated_at = null, updated_at = now()
   where staff_code = v_code;
  if not found then return jsonb_build_object('ok', false, 'code', 'NOT_ACTIVATED'); end if;
  return jsonb_build_object('ok', true);
end $$;

-- Kiểm ca: valid=false khi ca đã chuyển sang thiết bị khác. Không trả hash/phone.
create or replace function public.fn_staff_session_check(p_code text, p_token text)
returns jsonb language sql stable security definer set search_path = public
as $$ select coalesce((
  select case when a.active_session_token is not null and a.active_session_token is distinct from p_token
              then jsonb_build_object('valid', false, 'device', a.active_device_label)
              else jsonb_build_object('valid', true) end
    from public.hnm_kitchen_staff_accounts a
   where auth.uid() is not null and a.staff_code = upper(btrim(coalesce(p_code, '')))
), jsonb_build_object('valid', true)) $$;

create or replace function public.fn_staff_logout(p_code text, p_token text)
returns jsonb language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'code', 'UNAUTHENTICATED'); end if;
  update public.hnm_kitchen_staff_accounts
     set active_session_token = null, active_device_label = null
   where staff_code = upper(btrim(coalesce(p_code, ''))) and active_session_token = p_token;
  return jsonb_build_object('ok', true);
end $$;

do $g$ declare f text; begin
  foreach f in array array[
    'public._staff_code_ok(text,text)', 'public._staff_pw_ok(text,text,text,text,text)',
    'public._staff_fail(text,integer,text)', 'public._staff_session_valid(text,text)'] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
  foreach f in array array[
    'public.fn_staff_login(text,text,text,text,text,boolean,text)',
    'public.fn_staff_change_password(text,text,text,text,text,text)',
    'public.fn_staff_admin_reset_password(text,text,text)',
    'public.fn_staff_session_check(text,text)', 'public.fn_staff_logout(text,text)'] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $g$;

-- ===== Khoá bảng: chỉ đi qua RPC (security definer vẫn đọc được) =====
drop policy if exists auth_all_hnm_kitchen_staff_accounts on public.hnm_kitchen_staff_accounts;
alter table public.hnm_kitchen_staff_accounts enable row level security;
revoke all on table public.hnm_kitchen_staff_accounts from anon, authenticated;

-- ===== verify_and_confirm_ward_handover: kiểm token ca ở server =====
-- Đây là overload client thật sự gọi (fn_verify_and_confirm_ward_handover 16 tham số không có trên production).
drop function if exists public.verify_and_confirm_ward_handover(text, text[], date, text, text, text, integer, integer, text, text, text);

CREATE OR REPLACE FUNCTION public.verify_and_confirm_ward_handover(p_courier_code text DEFAULT NULL::text, p_order_ids text[] DEFAULT NULL::text[], p_handover_date date DEFAULT CURRENT_DATE, p_department_name text DEFAULT NULL::text, p_meal_session text DEFAULT NULL::text, p_floor_label text DEFAULT NULL::text, p_total_reported integer DEFAULT 0, p_total_delivered integer DEFAULT 0, p_actual_time text DEFAULT NULL::text, p_delivery_temp text DEFAULT NULL::text, p_received_by text DEFAULT NULL::text, p_session_token text DEFAULT NULL::text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_dept text := trim(coalesce(p_department_name, ''));
  v_session text := trim(coalesce(p_meal_session, ''));
  v_date date := coalesce(p_handover_date, current_date);
  v_courier text := nullif(trim(coalesce(p_courier_code, '')), '');
  v_floor text := nullif(trim(coalesce(p_floor_label, '')), '');
  v_time text := coalesce(
    nullif(trim(coalesce(p_actual_time, '')), ''),
    to_char((now() at time zone 'Asia/Ho_Chi_Minh'), 'HH24:MI')
  );
  v_temp_text text := nullif(trim(coalesce(p_delivery_temp, '')), '');
  v_temp_num numeric(5, 2);
  v_receiver text := nullif(trim(coalesce(p_received_by, '')), '');
  v_reported_qty integer := greatest(0, coalesce(p_total_reported, 0));
  v_delivered_qty integer := greatest(0, coalesce(p_total_delivered, 0));
  v_existing_id text;
  v_actor_display text;
begin
  -- Phải có mã giao hàng hợp lệ và token ca đúng (do fn_staff_login cấp).
  if v_courier is null or v_courier !~* '^GNBL(0[1-9]|10)$' then
    raise exception 'COURIER_CODE_INVALID';
  end if;
  if not public._staff_session_valid(v_courier, p_session_token) then
    raise exception 'SESSION_INVALID';
  end if;
  if v_dept = '' then
    raise exception 'Thiếu tên khoa phòng bàn giao (p_department_name).';
  end if;

  -- Thử bóc tách số nhiệt độ nếu nhập dạng "65°C" hoặc "65.5"
  begin
    if v_temp_text is not null then
      v_temp_num := nullif(regexp_replace(v_temp_text, '[^0-9\.]', '', 'g'), '')::numeric(5, 2);
    end if;
  exception
    when others then
      v_temp_num := null;
  end;

  -- Lấy tên hiển thị nhân viên nếu có trong bảng hnm_kitchen_staff_accounts
  v_actor_display := coalesce(v_courier, 'TO_GIAO_NHAN');
  if v_courier is not null then
    begin
      select coalesce(nullif(trim(full_name), ''), nullif(trim(staff_code), ''), v_actor_display)
        into v_actor_display
      from public.hnm_kitchen_staff_accounts
      where upper(trim(staff_code)) = upper(v_courier)
      limit 1;
    exception
      when others then
        v_actor_display := coalesce(v_courier, 'TO_GIAO_NHAN');
    end;
  end if;

  -- Tìm biên bản khớp ngày + khoa + khung giờ
  select id::text
    into v_existing_id
  from public.hnm_handover_slips
  where handover_date = v_date
    and lower(trim(coalesce(department_name, ''))) = lower(v_dept)
    and (
      v_session = ''
      or v_session = 'ALL'
      or v_session = 'ALL_SLOTS'
      or coalesce(meal_session, '') = v_session
    )
  order by created_at desc nulls last
  limit 1;

  if v_existing_id is not null then
    execute format(
      $q$
      update public.hnm_handover_slips
      set
        meal_session = case when $2 <> '' then $2 else meal_session end,
        floor_label = coalesce($3, floor_label),
        actual_time = $4,
        delivered_by = coalesce($5, delivered_by),
        received_by = coalesce($6, received_by),
        total_reported = case when $7 > 0 then $7 else total_reported end,
        total_delivered = case when $8 > 0 then $8 else total_delivered end,
        delivery_temp = coalesce($9, delivery_temp),
        delivery_temp_c = coalesce($10, delivery_temp_c),
        status = 'COMPLETED',
        is_verified = true,
        verified_at = now(),
        updated_at = now()
      where id::text = $1
      $q$
    )
    using
      v_existing_id,
      v_session,
      v_floor,
      v_time,
      v_courier,
      v_receiver,
      v_reported_qty,
      v_delivered_qty,
      v_temp_text,
      v_temp_num;
  else
    insert into public.hnm_handover_slips (
      handover_date,
      department_name,
      meal_session,
      floor_label,
      actual_time,
      delivered_by,
      received_by,
      total_reported,
      total_delivered,
      delivery_temp,
      delivery_temp_c,
      status,
      is_verified,
      verified_at,
      created_at,
      updated_at
    )
    values (
      v_date,
      v_dept,
      nullif(v_session, ''),
      v_floor,
      v_time,
      v_courier,
      v_receiver,
      v_reported_qty,
      v_delivered_qty,
      v_temp_text,
      v_temp_num,
      'COMPLETED',
      true,
      now(),
      now(),
      now()
    );
  end if;

  -- Nếu có truyền danh sách order_ids thì cập nhật trạng thái Delivered cho các y lệnh đó
  if p_order_ids is not null and array_length(p_order_ids, 1) > 0 then
    begin
      update public.hnm_therapeutic_orders
      set status = 'Delivered'
      where id::text = any(p_order_ids);
    exception
      when others then
        -- Không làm gián đoạn bàn giao nếu cột/kiểu id khác định dạng
        null;
    end;
  end if;

  return v_actor_display;
end;
$function$;

revoke all on function public.verify_and_confirm_ward_handover(text, text[], date, text, text, text, integer, integer, text, text, text, text) from public, anon;
grant execute on function public.verify_and_confirm_ward_handover(text, text[], date, text, text, text, integer, integer, text, text, text, text) to authenticated, service_role;
