-- T-0198: bàn giao khoa đăng nhập PIN, cùng 2 lỗi đã vá ở kiosk (T-0192/T-0193): (1) nhiệt độ sai định dạng bị nuốt thành null -> từ chối (nhận dấu phẩy, > 120 hoặc không có số là lỗi); (2) meal_session rỗng khi chưa có biên bản làm lệnh chèn vỡ vì cột NOT NULL -> ghi 'ALL'.
-- create or replace giữ nguyên chữ ký và quyền. Hoàn tác: docs/rollback/20261217180000_ward_handover_temp_and_empty_session.undo.sql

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
  if v_temp_text is not null then
    begin
      v_temp_num := nullif(regexp_replace(replace(v_temp_text, ',', '.'), '[^0-9\.]', '', 'g'), '')::numeric(5, 2);
    exception
      when others then
        v_temp_num := null;
    end;
    if v_temp_num is null or v_temp_num > 120 then
      raise exception 'Nhiệt độ giao hàng không hợp lệ: %', v_temp_text;
    end if;
  end if;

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
      coalesce(nullif(v_session, ''), 'ALL'),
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

  -- p_order_ids được giữ trong chữ ký cho tương thích nhưng bị bỏ qua: hàm chỉ lưu biên bản; đánh dấu y lệnh "đã giao" do CHEF/QA qua cổng QA Bếp B1 (fn_deliver_therapeutic_orders).

  return v_actor_display;
end;
$function$;
