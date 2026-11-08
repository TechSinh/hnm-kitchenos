do $$
begin
  if to_regclass('public.hnm_therapeutic_orders') is null
    or to_regprocedure('public.get_user_role(uuid)') is null
    or to_regprocedure('public.fn_deliver_therapeutic_orders(uuid,uuid[],uuid)') is null then
    raise exception 'SABL delivery requires the existing therapeutic order and B1 QA delivery workflow';
  end if;
end;
$$;

create table if not exists public.sabl_delivery_records (
  order_id uuid primary key references public.hnm_therapeutic_orders(id) on delete restrict,
  batch_id uuid not null references public.production_batches(batch_id) on delete restrict,
  status text not null check (status in (
    'DISPATCHED', 'IN_TRANSIT', 'HANDED_OFF', 'WAITING_PATIENT',
    'HANDOVER_TO_NURSE', 'DELIVERED', 'COLLECTED', 'RECALLED'
  )),
  vehicle_code text not null,
  vehicle_type text not null check (vehicle_type = 'CLEAN_SABL'),
  dispatch_temp numeric not null check (dispatch_temp >= 60),
  cooking_end_at timestamptz not null,
  dispatched_at timestamptz not null default now(),
  route text,
  handoff_temp numeric,
  handoff_at timestamptz,
  nurse_signature text,
  bedside_at timestamptz,
  waiting_minutes integer check (waiting_minutes is null or waiting_minutes >= 0),
  nurse_note text,
  collection_vehicle_code text,
  collection_vehicle_type text check (collection_vehicle_type is null or collection_vehicle_type = 'DIRTY_TRAY'),
  tray_collection_at timestamptz,
  tray_collection_late boolean not null default false,
  updated_at timestamptz not null default now()
);

create index if not exists sabl_delivery_batch_status_idx
  on public.sabl_delivery_records(batch_id, status);

create table if not exists public.sabl_delivery_incidents (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.production_batches(batch_id) on delete restrict,
  order_id uuid not null references public.hnm_therapeutic_orders(id) on delete restrict,
  form_code text not null check (form_code = 'C.5.01-BM'),
  reason text not null,
  notify_role text not null check (notify_role = 'BEP_TRUONG'),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.sabl_delivery_actions (
  idempotency_key uuid primary key,
  order_id uuid not null references public.hnm_therapeutic_orders(id) on delete restrict,
  action text not null,
  result jsonb not null,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

alter table public.sabl_delivery_records enable row level security;
alter table public.sabl_delivery_incidents enable row level security;
alter table public.sabl_delivery_actions enable row level security;

revoke all on public.sabl_delivery_records, public.sabl_delivery_incidents, public.sabl_delivery_actions
  from public, anon, authenticated;
grant select on public.sabl_delivery_records to authenticated;

drop policy if exists sabl_delivery_records_read on public.sabl_delivery_records;
create policy sabl_delivery_records_read on public.sabl_delivery_records
  for select to authenticated
  using (coalesce(public.get_user_role(auth.uid()), '') in ('ADMIN', 'CHEF', 'QA'));

create or replace function public.fn_record_sabl_delivery(
  p_order_id uuid,
  p_action text,
  p_payload jsonb,
  p_idempotency_key uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_actor uuid := auth.uid();
  v_order public.hnm_therapeutic_orders%rowtype;
  v_record public.sabl_delivery_records%rowtype;
  v_previous public.sabl_delivery_actions%rowtype;
  v_status text;
  v_dispatch_temp numeric;
  v_handoff_temp numeric;
  v_waiting_minutes integer;
  v_now timestamptz := clock_timestamp();
  v_reason text;
  v_result jsonb;
  v_vehicle_code text;
  v_route text;
  v_signature text;
  v_patient_name text;
  v_room_bed text;
  v_diet_code text;
  v_is_patient_present boolean;
  v_cooking_end_at timestamptz;
  v_late boolean;
begin
  if v_actor is null or coalesce(public.get_user_role(v_actor), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền cập nhật giao nhận SABL';
  end if;
  if p_order_id is null or p_idempotency_key is null or p_action is null
    or p_action not in ('DISPATCH', 'IN_TRANSIT', 'HANDOFF', 'BEDSIDE', 'COLLECT')
    or jsonb_typeof(p_payload) is distinct from 'object' then
    raise exception 'Thông tin giao nhận SABL hoặc khóa chống trùng không hợp lệ';
  end if;

  perform pg_advisory_xact_lock(7, hashtext(p_idempotency_key::text));
  select * into v_previous from public.sabl_delivery_actions
   where idempotency_key = p_idempotency_key;
  if found then
    if v_previous.order_id is distinct from p_order_id
      or v_previous.action is distinct from p_action
      or v_previous.created_by is distinct from v_actor then
      raise exception 'Khóa chống trùng đã được dùng cho thao tác giao nhận khác';
    end if;
    return v_previous.result;
  end if;

  select * into v_order from public.hnm_therapeutic_orders
   where id = p_order_id for update;
  if not found or v_order.production_batch_id is null then
    raise exception 'Không tìm thấy y lệnh gắn với mẻ Bếp B1';
  end if;

  select * into v_record from public.sabl_delivery_records
   where order_id = p_order_id for update;

  if p_action = 'DISPATCH' then
    if found or upper(coalesce(v_order.status, '')) <> 'PACKAGED' then
      raise exception 'Chỉ y lệnh đã đóng gói và chưa xuất bếp mới được phép dispatch';
    end if;
    if exists (
      select 1 from public.sabl_delivery_incidents
       where batch_id = v_order.production_batch_id
    ) then
      raise exception 'Mẻ đã bị thu hồi theo NCR C.5.01-BM; không được dispatch';
    end if;
    v_dispatch_temp := nullif(p_payload->>'dispatchTemp', '')::numeric;
    v_vehicle_code := nullif(btrim(p_payload->>'vehicleCode'), '');
    v_diet_code := nullif(btrim(p_payload->>'dietCode'), '');
    v_cooking_end_at := nullif(p_payload->>'cookingEndTime', '')::timestamptz;
    if v_dispatch_temp is null or v_dispatch_temp < 60 then
      raise exception 'BLOCK_DISPATCH: SOP C.2.BV11 yêu cầu nhiệt độ xuất bếp tối thiểu 60°C';
    end if;
    if v_vehicle_code not in ('XE_03', 'XE_04', 'XE_05', 'XE_06')
      or p_payload->>'vehicleType' is distinct from 'CLEAN_SABL' then
      raise exception 'SOP C.2.BV11: Chỉ xe luồng sạch XE_03 đến XE_06 được giao suất SABL';
    end if;
    if v_diet_code is distinct from btrim(v_order.diet_code) then
      raise exception 'Mã chế độ ăn không khớp y lệnh SABL';
    end if;
    if v_cooking_end_at is null or v_cooking_end_at > v_now then
      raise exception 'Thời điểm kết thúc nấu phải hợp lệ và không ở tương lai';
    end if;
    insert into public.sabl_delivery_records (
      order_id, batch_id, status, vehicle_code, vehicle_type, dispatch_temp, cooking_end_at
    ) values (
      p_order_id, v_order.production_batch_id, 'DISPATCHED', v_vehicle_code, 'CLEAN_SABL',
      v_dispatch_temp, v_cooking_end_at
    ) returning * into v_record;

  elsif not found then
    raise exception 'Y lệnh chưa có hồ sơ xuất bếp';
  elsif p_action = 'IN_TRANSIT' then
    if v_record.status <> 'DISPATCHED' then
      raise exception 'Chỉ được bắt đầu vận chuyển sau khi xác nhận xuất bếp';
    end if;
    v_route := nullif(btrim(p_payload->>'route'), '');
    if v_route is null then raise exception 'Phải ghi tuyến vận chuyển đến tầng/khoa'; end if;
    update public.sabl_delivery_records set status = 'IN_TRANSIT', route = v_route, updated_at = v_now
     where order_id = p_order_id returning * into v_record;

  elsif p_action = 'HANDOFF' then
    if v_record.status <> 'IN_TRANSIT' then
      raise exception 'Y lệnh phải đang vận chuyển trước khi bàn giao tại khoa';
    end if;
    v_handoff_temp := nullif(p_payload->>'handoffTemp', '')::numeric;
    v_signature := nullif(btrim(p_payload->>'nurseSignature'), '');
    if v_signature is null then raise exception 'C_5.BV08-BM: Bắt buộc có xác nhận Điều dưỡng trực ca'; end if;
    if v_handoff_temp is null or v_handoff_temp <= 50
      or v_now - v_record.cooking_end_at > interval '120 minutes' then
      v_reason := case
        when v_handoff_temp is null or v_handoff_temp <= 50 then 'Nhiệt độ bàn giao không đạt yêu cầu trên 50°C'
        else 'Quá SLA 120 phút kể từ thời điểm kết thúc nấu'
      end;
      insert into public.sabl_delivery_incidents (
        batch_id, order_id, form_code, reason, notify_role, created_by
      ) values (
        v_record.batch_id, p_order_id, 'C.5.01-BM', v_reason, 'BEP_TRUONG', v_actor
      );
      update public.sabl_delivery_records set status = 'RECALLED', updated_at = v_now
       where batch_id = v_record.batch_id;
      v_result := jsonb_build_object(
        'ok', false, 'status', 'RECALLED',
        'message', v_reason || '. Lô đã bị thu hồi; đã ghi NCR C.5.01-BM và cảnh báo BEP_TRUONG.'
      );
    else
      update public.sabl_delivery_records
         set status = 'HANDED_OFF', handoff_temp = v_handoff_temp,
             handoff_at = v_now, nurse_signature = v_signature, updated_at = v_now
       where order_id = p_order_id returning * into v_record;
      perform public.fn_deliver_therapeutic_orders(
        v_record.batch_id, array[p_order_id], p_idempotency_key
      );
    end if;

  elsif p_action = 'BEDSIDE' then
    if v_record.status not in ('HANDED_OFF', 'WAITING_PATIENT') then
      raise exception 'Y lệnh chưa được bàn giao Điều dưỡng tại khoa';
    end if;
    v_is_patient_present := coalesce((p_payload->>'isPatientPresent')::boolean, false);
    v_waiting_minutes := (p_payload->>'waitingMinutes')::integer;
    if v_waiting_minutes is null or v_waiting_minutes < 0 then
      raise exception 'Thời gian chờ phải là số phút không âm';
    end if;
    v_patient_name := nullif(btrim(p_payload->>'patientName'), '');
    v_room_bed := nullif(btrim(p_payload->>'roomBedNumber'), '');
    v_diet_code := nullif(btrim(p_payload->>'dietCode'), '');
    if v_is_patient_present and (
      v_patient_name is distinct from btrim(v_order.patient_name)
      or v_room_bed is distinct from btrim(v_order.room_bed)
      or v_diet_code is distinct from btrim(v_order.diet_code)
    ) then
      raise exception 'SOP C.2.BV11: Đối chiếu tại giường không khớp đầy đủ tên, buồng/giường và mã chế độ';
    end if;
    if not v_is_patient_present and v_waiting_minutes > 15
      and nullif(btrim(p_payload->>'nurseNote'), '') is null then
      raise exception 'C_5.BV08-BM: Quá 15 phút phải ghi nhận bàn giao và ghi chú Điều dưỡng';
    end if;
    v_status := case
      when v_is_patient_present then 'DELIVERED'
      when v_waiting_minutes > 15 then 'HANDOVER_TO_NURSE'
      else 'WAITING_PATIENT'
    end;
    update public.sabl_delivery_records
       set status = v_status, bedside_at = v_now, waiting_minutes = v_waiting_minutes,
           nurse_note = nullif(btrim(p_payload->>'nurseNote'), ''), updated_at = v_now
     where order_id = p_order_id returning * into v_record;
    v_result := jsonb_build_object('ok', true, 'status', v_status);

  elsif p_action = 'COLLECT' then
    if v_record.status not in ('DELIVERED', 'HANDOVER_TO_NURSE') then
      raise exception 'Chỉ được thu khay sau khi phát suất hoặc bàn giao Điều dưỡng';
    end if;
    v_vehicle_code := nullif(btrim(p_payload->>'vehicleCode'), '');
    if p_payload->>'vehicleType' is distinct from 'DIRTY_TRAY'
      or v_vehicle_code is null
      or v_vehicle_code in ('XE_03', 'XE_04', 'XE_05', 'XE_06') then
      raise exception 'C_5.BV09-BM: Cấm dùng xe luồng sạch để thu khay bẩn';
    end if;
    v_late := v_now - v_record.handoff_at > interval '120 minutes';
    update public.sabl_delivery_records
       set status = 'COLLECTED', collection_vehicle_code = v_vehicle_code,
           collection_vehicle_type = 'DIRTY_TRAY', tray_collection_at = v_now,
           tray_collection_late = v_late, updated_at = v_now
     where order_id = p_order_id returning * into v_record;
    v_result := jsonb_build_object(
      'ok', true, 'status', 'COLLECTED',
      'warning', case when v_late
        then 'Vi phạm SLA thu hồi >120 phút; đã ghi nhận cảnh báo C_5.BV09-BM.'
        else null end
    );
  end if;

  if v_result is null then
    v_result := jsonb_build_object('ok', true, 'status', v_record.status);
  end if;
  insert into public.sabl_delivery_actions (idempotency_key, order_id, action, result, created_by)
  values (p_idempotency_key, p_order_id, p_action, v_result, v_actor);
  return v_result;
end;
$$;

revoke all on function public.fn_record_sabl_delivery(uuid, text, jsonb, uuid) from public, anon;
grant execute on function public.fn_record_sabl_delivery(uuid, text, jsonb, uuid) to authenticated;

notify pgrst, 'reload schema';
