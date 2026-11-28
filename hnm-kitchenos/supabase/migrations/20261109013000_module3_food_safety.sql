create table if not exists public.hnm_food_safety_logs (
  id uuid primary key default gen_random_uuid(),
  idempotency_key uuid not null unique,
  log_type text not null check (log_type in ('THAW', 'PREP')),
  data jsonb not null,
  note text,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);
alter table public.hnm_food_safety_logs enable row level security;
revoke all on public.hnm_food_safety_logs from public, anon, authenticated;
grant select on public.hnm_food_safety_logs to authenticated;
create policy food_safety_log_read on public.hnm_food_safety_logs for select to authenticated
  using (coalesce(public.get_user_role(auth.uid()), '') in ('ADMIN', 'CHEF', 'QA'));

alter table public.hnm_three_step_inspections
  add column if not exists sample_type text,
  add column if not exists inspection_details jsonb,
  add column if not exists thaw_log_id uuid references public.hnm_food_safety_logs(id) on delete restrict;

create or replace function public.fn_record_food_safety_log(p_key uuid, p_type text, p_data jsonb)
returns public.hnm_food_safety_logs
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  result public.hnm_food_safety_logs;
  minutes numeric;
  temp numeric;
  note_text text;
  label text;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền ghi nhật ký an toàn thực phẩm';
  end if;
  if p_key is null or p_type is null or p_type not in ('THAW', 'PREP')
    or jsonb_typeof(p_data) is distinct from 'object' or nullif(btrim(p_data->>'ingredient'), '') is null then
    raise exception 'Thông tin nhật ký SOP không hợp lệ';
  end if;
  perform pg_advisory_xact_lock(10, hashtext(p_key::text));
  select * into result from public.hnm_food_safety_logs where idempotency_key = p_key;
  if found then
    if result.created_by <> auth.uid() or result.log_type <> p_type or result.data <> p_data then
      raise exception 'Khóa chống trùng đã được dùng cho nội dung khác';
    end if;
    return result;
  end if;
  if p_type = 'THAW' then
    minutes := extract(epoch from ((p_data->>'end')::timestamptz - (p_data->>'start')::timestamptz)) / 60;
    if minutes is null or minutes::text in ('NaN', 'Infinity', '-Infinity') or minutes <= 0 then raise exception 'SOP C.2.04: Giờ kết thúc phải sau giờ bắt đầu'; end if;
    if p_data->'bansConfirmed' is distinct from 'true'::jsonb
      or p_data->'roomTemp' is distinct from 'false'::jsonb or p_data->'unsealedWater' is distinct from 'false'::jsonb
      or p_data->'mixedCooked' is distinct from 'false'::jsonb or p_data->'refrozen' is distinct from 'false'::jsonb
      or p_data->'indefiniteWait' is distinct from 'false'::jsonb then
      raise exception 'SOP C.2.04: Vi phạm hoặc chưa xác nhận 5 lệnh cấm';
    end if;
    temp := nullif(p_data->>'temperature', '')::numeric;
    if temp::text in ('NaN', 'Infinity', '-Infinity') then raise exception 'SOP C.2.04: Nhiệt độ không hợp lệ'; end if;
    case p_data->>'method'
      when 'REFRIGERATOR_0_5C' then
        label := 'Tủ mát';
        if temp is null or temp not between 0 and 5 or minutes not between 720 and 1440
          or p_data->'bottomShelf' is distinct from 'true'::jsonb or p_data->'sealedContainer' is distinct from 'true'::jsonb then
          raise exception 'SOP C.2.04: Tủ mát 0–5°C, 12–24 giờ, ngăn dưới và thùng kín';
        end if;
      when 'RUNNING_WATER_UNDER_21C' then
        label := 'Nước chảy';
        if temp is null or temp >= 21 or minutes > 120 or p_data->'sealedBag' is distinct from 'true'::jsonb
          or p_data->'cookImmediately' is distinct from 'true'::jsonb then
          raise exception 'SOP C.2.04: Nước chảy dưới 21°C, tối đa 120 phút, bọc kín và nấu ngay';
        end if;
      when 'MICROWAVE_IMMEDIATE_COOK' then
        label := 'Vi sóng';
        if p_data->'cookImmediately' is distinct from 'true'::jsonb or p_data->'bulkBatch' is distinct from 'false'::jsonb then
          raise exception 'SOP C.2.04: Vi sóng phải nấu ngay và không dùng cho lô lớn';
        end if;
      else raise exception 'SOP C.2.04: Phương pháp không hợp lệ';
    end case;
    note_text := format('Rã đông %s: %s - %s', label,
      to_char((p_data->>'start')::timestamptz at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI'),
      to_char((p_data->>'end')::timestamptz at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI'));
  else
    if p_data->'handwashed' is distinct from 'true'::jsonb or p_data->'glovesChanged' is distinct from 'true'::jsonb then
      raise exception 'SOP C.2.05: Bắt buộc rửa tay và thay găng';
    end if;
    if p_data->>'zone' not in ('ZONE_SO_CHE', 'ZONE_NAU', 'ZONE_CHIA_SUAT') or p_data->>'zone' is null then
      raise exception 'SOP C.2.05: Khu vực không hợp lệ';
    end if;
    case p_data->>'color'
      when 'XANH_LA' then
        if p_data->'wash1' is distinct from 'true'::jsonb or p_data->'wash2' is distinct from 'true'::jsonb or p_data->'wash3' is distinct from 'true'::jsonb then raise exception 'SOP C.2.05: Rau củ phải rửa đủ 3 bước'; end if;
      when 'VANG' then
        if p_data->'runningWater' is distinct from 'true'::jsonb or p_data->'stagnantWater' is distinct from 'false'::jsonb then raise exception 'SOP C.2.05: Thịt phải rửa nước chảy, không ngâm'; end if;
      when 'XANH_BIEN' then
        if p_data->'seafoodZone' is distinct from 'true'::jsonb or p_data->'drained' is distinct from 'true'::jsonb then raise exception 'SOP C.2.05: Hải sản phải ở khu riêng và để ráo'; end if;
      when 'DO' then
        if p_data->>'zone' <> 'ZONE_CHIA_SUAT' then raise exception 'SOP C.2.05: Hoa quả cắt chỉ tại khu chia suất'; end if;
        if p_data->>'fruitStorage' = 'CHILLED' then
          temp := nullif(p_data->>'fruitTemp', '')::numeric;
          if temp is null or temp::text in ('NaN', 'Infinity', '-Infinity') or temp not between 0 and 5 then raise exception 'SOP C.2.05: Bảo quản hoa quả ở 0–5°C'; end if;
        elsif p_data->>'fruitStorage' is distinct from 'ROOM' then raise exception 'SOP C.2.05: Chọn điều kiện bảo quản hoa quả';
        end if;
      when 'TRANG', 'GHI' then
        if p_data->>'zone' not in ('ZONE_NAU', 'ZONE_CHIA_SUAT') then raise exception 'SOP C.2.05: Dụng cụ trắng/ghi không dùng tại khu sơ chế'; end if;
      else raise exception 'SOP C.2.05: Mã màu không hợp lệ';
    end case;
    minutes := nullif(p_data->>'waitMinutes', '')::numeric;
    if minutes is null or minutes::text in ('NaN', 'Infinity', '-Infinity') or minutes < 0 then raise exception 'SOP C.2.05: Thời gian chờ không hợp lệ'; end if;
    if p_data->>'color' = 'DO' and p_data->>'fruitStorage' = 'ROOM' and minutes > 30 then
      raise exception 'SOP C.2.05: Hoa quả cắt ở nhiệt độ phòng không quá 30 phút';
    end if;
    if minutes > 30 then note_text := 'Cảnh báo SOP C.2.05: tồn đọng quá 30 phút'; end if;
  end if;
  insert into public.hnm_food_safety_logs(idempotency_key, log_type, data, note, created_by)
  values (p_key, p_type, p_data, note_text, auth.uid()) returning * into result;
  return result;
end $$;

create or replace function public.fn_record_three_step_inspection_v2(
  p_key uuid, p_step integer, p_dish text, p_batch uuid, p_box text,
  p_amount numeric, p_storage numeric, p_signature text, p_details jsonb
)
returns public.hnm_three_step_inspections
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  result public.hnm_three_step_inspections;
  temp numeric;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền ghi kiểm thực 3 bước';
  end if;
  if p_step is null or p_step not between 1 and 3 then raise exception 'C.5.05-BM: Bước kiểm thực không hợp lệ'; end if;
  if p_details is null or jsonb_typeof(p_details) <> 'object' then raise exception 'C.5.05-BM: Thiếu nội dung kiểm thực'; end if;
  if nullif(p_details->>'thawLogId', '') is not null and
    (p_step <> 2 or not exists (select 1 from public.hnm_food_safety_logs
      where id = (p_details->>'thawLogId')::uuid and log_type = 'THAW')) then
    raise exception 'C.5.05-BM: Nhật ký rã đông không hợp lệ cho Mẫu số 2';
  end if;
  if p_step = 1 and (p_details->'sensory' is distinct from 'true'::jsonb or p_details->'coldTemperature' is distinct from 'true'::jsonb
    or p_details->'documents' is distinct from 'true'::jsonb or p_details->'expiry' is distinct from 'true'::jsonb) then
    raise exception 'C.5.05-BM: Phải kiểm tra đủ các tiêu chí tiếp nhận';
  elsif p_step = 2 then
    temp := nullif(p_details->>'coreTemp', '')::numeric;
    if temp is null or temp::text in ('NaN', 'Infinity', '-Infinity') or (p_details->>'foodType' = 'MEAT_FISH' and temp < 75)
      or (p_details->>'foodType' = 'SOUP' and temp <> 100)
      or coalesce(p_details->>'foodType', '') not in ('MEAT_FISH', 'SOUP') then
      raise exception 'C.5.05-BM: Tâm thịt/cá ≥75°C; canh/súp 100°C';
    end if;
  elsif p_step = 3 then
    temp := nullif(p_details->>'holdingTemp', '')::numeric;
    if temp is null or temp::text in ('NaN', 'Infinity', '-Infinity') or temp < 60 then raise exception 'C.5.05-BM: Giữ nóng phải ≥60°C'; end if;
  end if;
  if p_amount is null or p_storage is null or p_amount::text in ('NaN', 'Infinity', '-Infinity')
    or p_storage::text in ('NaN', 'Infinity', '-Infinity') or p_storage not between 2 and 8 or p_details->'sealed' is distinct from 'true'::jsonb
    or (p_details->>'sampleType' = 'SOLID' and p_amount < 100)
    or (p_details->>'sampleType' = 'LIQUID' and p_amount < 150)
    or coalesce(p_details->>'sampleType', '') not in ('SOLID', 'LIQUID') then
    raise exception 'C.5.05-BM: Mẫu đặc ≥100g, lỏng ≥150ml, niêm phong ở 2–8°C';
  end if;
  
  if to_regprocedure('public.fn_record_three_step_inspection(uuid,integer,text,uuid,text,numeric,numeric,text)') is not null then
    select * into result from public.fn_record_three_step_inspection(p_key, p_step, p_dish, p_batch, p_box, p_amount, p_storage, p_signature);
    if result.inspection_details is not null and result.inspection_details is distinct from p_details then
      raise exception 'Khóa chống trùng đã được dùng cho nội dung kiểm thực khác';
    end if;
    update public.hnm_three_step_inspections set inspection_details = p_details, sample_type = p_details->>'sampleType',
      thaw_log_id = nullif(p_details->>'thawLogId', '')::uuid
      where id = result.id returning * into result;
  else
    insert into public.hnm_three_step_inspections (inspection_step, dish_name, production_batch_id, sample_box, sample_amount, storage_temp, inspector_signature, idempotency_key, inspection_details, sample_type, thaw_log_id)
    values (p_step, p_dish, p_batch, p_box, p_amount, p_storage, p_signature, p_key, p_details, p_details->>'sampleType', nullif(p_details->>'thawLogId', '')::uuid)
    on conflict (idempotency_key) do update set inspection_details = excluded.inspection_details
    returning * into result;
  end if;
  return result;
end $$;

create or replace function public.fn_dispose_three_step_sample_v2(p_id uuid, p_key uuid)
returns public.hnm_three_step_inspections
language plpgsql security definer set search_path = public, pg_temp as $$
declare sample public.hnm_three_step_inspections;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền hủy mẫu kiểm thực';
  end if;
  select * into sample from public.hnm_three_step_inspections where id = p_id for update;
  if not found or sample.expiry_time is null or sample.expiry_time > now() then raise exception 'C.5.05-BM: Chưa đủ 24 giờ lưu mẫu'; end if;
  if sample.status = 'Disposed' and sample.disposal_idempotency_key is distinct from p_key then
    raise exception 'Mẫu kiểm thực đã được hủy';
  end if;
  
  if to_regprocedure('public.fn_dispose_three_step_sample(uuid,uuid)') is not null then
    return public.fn_dispose_three_step_sample(p_id, p_key);
  else
    update public.hnm_three_step_inspections set status = 'Disposed', disposal_idempotency_key = p_key where id = p_id returning * into sample;
    return sample;
  end if;
end $$;

revoke all on function public.fn_record_food_safety_log(uuid,text,jsonb) from public, anon;
revoke all on function public.fn_record_three_step_inspection_v2(uuid,integer,text,uuid,text,numeric,numeric,text,jsonb) from public, anon;
revoke all on function public.fn_dispose_three_step_sample_v2(uuid,uuid) from public, anon;
grant execute on function public.fn_record_food_safety_log(uuid,text,jsonb) to authenticated;
grant execute on function public.fn_record_three_step_inspection_v2(uuid,integer,text,uuid,text,numeric,numeric,text,jsonb) to authenticated;
grant execute on function public.fn_dispose_three_step_sample_v2(uuid,uuid) to authenticated;
notify pgrst, 'reload schema';