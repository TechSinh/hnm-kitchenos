create table if not exists public.hnm_ccp_logs (
  id uuid primary key default gen_random_uuid(),
  checkpoint_name text not null,
  target_min numeric not null,
  target_max numeric not null,
  recorded_value numeric not null,
  is_compliant boolean not null,
  corrective_action text,
  recorded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint hnm_ccp_logs_valid_range check (target_min <= target_max),
  constraint hnm_ccp_logs_compliance_value check (
    is_compliant = (recorded_value between target_min and target_max)
  ),
  constraint hnm_ccp_logs_corrective_action check (
    is_compliant or nullif(trim(corrective_action), '') is not null
  )
);

create table if not exists public.hnm_three_step_inspections (
  id uuid primary key default gen_random_uuid(),
  step_type smallint not null check (step_type between 1 and 3),
  dish_name text not null,
  sample_box_code text,
  sample_weight_ml numeric not null check (sample_weight_ml > 0),
  storage_temp numeric not null,
  expiry_time timestamptz not null,
  inspector_signature text not null,
  status text not null default 'Storing' check (status in ('Storing', 'Incidents', 'Disposed')),
  created_at timestamptz not null default now()
);

create table if not exists public.ccp_soft_gate_overrides (
  override_id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.production_batches(batch_id) on delete restrict,
  gate_type text not null check (gate_type in ('THREE_STEP_CHECK', 'CCP_TEMPERATURE')),
  recorded_value jsonb not null,
  override_reason text not null check (char_length(trim(override_reason)) >= 10),
  authorized_by uuid not null references auth.users(id) on delete restrict,
  authorized_role text not null check (authorized_role in ('ADMIN', 'CHEF')),
  idempotency_key uuid not null unique,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.ccp_soft_gate_overrides
  add column if not exists authorized_role text,
  add column if not exists idempotency_key uuid,
  add column if not exists expires_at timestamptz,
  add column if not exists consumed_at timestamptz;

alter table public.hnm_ccp_logs enable row level security;
alter table public.hnm_three_step_inspections enable row level security;
alter table public.ccp_soft_gate_overrides enable row level security;

drop policy if exists "qa_logs_authenticated_read" on public.hnm_ccp_logs;
create policy "qa_logs_authenticated_read" on public.hnm_ccp_logs
  for select to authenticated using (true);
drop policy if exists "three_step_authenticated_read" on public.hnm_three_step_inspections;
create policy "three_step_authenticated_read" on public.hnm_three_step_inspections
  for select to authenticated using (true);
drop policy if exists "ccp_overrides_authorized_read" on public.ccp_soft_gate_overrides;
create policy "ccp_overrides_authorized_read" on public.ccp_soft_gate_overrides
  for select to authenticated
  using (coalesce(public.get_user_role(auth.uid()), '') in ('ADMIN', 'CHEF', 'QA'));

grant select on public.hnm_ccp_logs, public.hnm_three_step_inspections to authenticated;
grant select on public.ccp_soft_gate_overrides to authenticated;
create index if not exists ccp_soft_gate_overrides_batch_expiry_idx
  on public.ccp_soft_gate_overrides(batch_id, gate_type, expires_at desc)
  where consumed_at is null;
create unique index if not exists ccp_soft_gate_overrides_idempotency_key_idx
  on public.ccp_soft_gate_overrides(idempotency_key)
  where idempotency_key is not null;

do $$
begin
  if exists (
    select 1 from pg_publication
    where pubname = 'supabase_realtime' and not puballtables
  ) then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'hnm_ccp_logs'
    ) then
      alter publication supabase_realtime add table public.hnm_ccp_logs;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'hnm_three_step_inspections'
    ) then
      alter publication supabase_realtime add table public.hnm_three_step_inspections;
    end if;
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ccp_soft_gate_overrides'
    ) then
      alter publication supabase_realtime add table public.ccp_soft_gate_overrides;
    end if;
  end if;
end;
$$;

alter table public.production_batches
  add column if not exists delivery_idempotency_key uuid;
create unique index if not exists production_batches_delivery_idempotency_key_idx
  on public.production_batches(delivery_idempotency_key)
  where delivery_idempotency_key is not null;

alter table public.hnm_ccp_logs
  add column if not exists production_batch_id uuid references public.production_batches(batch_id) on delete restrict;

alter table public.hnm_three_step_inspections
  add column if not exists production_batch_id uuid references public.production_batches(batch_id) on delete restrict;

create index if not exists hnm_ccp_logs_production_batch_id_idx
  on public.hnm_ccp_logs(production_batch_id, created_at desc);
create index if not exists hnm_three_step_inspections_production_batch_id_idx
  on public.hnm_three_step_inspections(production_batch_id, step_type);

alter table public.hnm_ccp_logs
  add column if not exists idempotency_key uuid;
alter table public.hnm_three_step_inspections
  add column if not exists idempotency_key uuid,
  add column if not exists disposal_idempotency_key uuid;

create unique index if not exists hnm_ccp_logs_idempotency_key_idx
  on public.hnm_ccp_logs(idempotency_key)
  where idempotency_key is not null;
create unique index if not exists hnm_three_step_inspections_idempotency_key_idx
  on public.hnm_three_step_inspections(idempotency_key)
  where idempotency_key is not null;
create unique index if not exists hnm_three_step_inspections_disposal_idempotency_key_idx
  on public.hnm_three_step_inspections(disposal_idempotency_key)
  where disposal_idempotency_key is not null;

create or replace function public.fn_override_batch_qa_gate(
  p_batch_id uuid,
  p_gate_type text,
  p_override_reason text,
  p_idempotency_key uuid
)
returns public.ccp_soft_gate_overrides
language plpgsql
security definer
set search_path = public
as $$
declare
  result public.ccp_soft_gate_overrides;
  actor_role text;
  qa_snapshot jsonb;
  gate_failed boolean;
begin
  actor_role := public.get_user_role(auth.uid());
  if auth.uid() is null or coalesce(actor_role, '') not in ('ADMIN', 'CHEF') then
    raise exception 'Chỉ ADMIN hoặc CHEF được mở khóa tạm thời';
  end if;
  if p_idempotency_key is null
     or p_batch_id is null
     or p_gate_type is null
     or p_gate_type not in ('THREE_STEP_CHECK', 'CCP_TEMPERATURE')
     or char_length(trim(coalesce(p_override_reason, ''))) < 10 then
    raise exception 'Thiếu dữ liệu hoặc lý do mở khóa hợp lệ (tối thiểu 10 ký tự)';
  end if;

  perform pg_advisory_xact_lock(2, hashtext(p_idempotency_key::text));
  select * into result from public.ccp_soft_gate_overrides
   where idempotency_key = p_idempotency_key;
  if found then
    if result.batch_id is distinct from p_batch_id
       or result.gate_type is distinct from p_gate_type
       or result.override_reason is distinct from trim(p_override_reason) then
      raise exception 'Idempotency key đã được dùng cho một yêu cầu mở khóa khác';
    end if;
    return result;
  end if;

  if not exists (
    select 1 from public.production_batches
     where batch_id = p_batch_id
       and status in ('PENDING', 'PREPARING', 'PACKAGED')
  ) then
    raise exception 'Chỉ có thể mở khóa cho mẻ sản xuất đang hoạt động';
  end if;

  if p_gate_type = 'CCP_TEMPERATURE' then
    select jsonb_build_object(
      'compliant', coalesce(latest.is_compliant, false),
      'recorded_value', latest.recorded_value,
      'recorded_at', latest.created_at
    ), not coalesce(latest.is_compliant, false) into qa_snapshot, gate_failed
    from public.production_batches batch
    left join lateral (
      select log.is_compliant, log.recorded_value, log.created_at
      from public.hnm_ccp_logs log
      where log.production_batch_id = batch.batch_id
        and log.checkpoint_name = 'Nhiệt độ tâm thức ăn (Nấu chín)'
        and log.created_at >= batch.created_at
      order by log.created_at desc
      limit 1
    ) latest on true
    where batch.batch_id = p_batch_id;
  else
    with latest_by_step as (
      select distinct on (step_type) step_type, status, expiry_time
      from public.hnm_three_step_inspections
      where production_batch_id = p_batch_id
      order by step_type, created_at desc
    )
    select jsonb_build_object(
      'valid_steps', coalesce(array_agg(step_type order by step_type)
        filter (where status = 'Storing' and expiry_time > now()), array[]::smallint[]),
      'step_count', count(*)
        filter (where status = 'Storing' and expiry_time > now())
    ), count(*) filter (where status = 'Storing' and expiry_time > now()) < 3
      into qa_snapshot, gate_failed
    from latest_by_step;
  end if;

  if not gate_failed then
    raise exception 'Không thể mở khóa: chốt QA này đã đạt yêu cầu';
  end if;

  insert into public.ccp_soft_gate_overrides (
    batch_id, gate_type, recorded_value, override_reason,
    authorized_by, authorized_role, idempotency_key, expires_at
  ) values (
    p_batch_id, p_gate_type, coalesce(qa_snapshot, '{}'::jsonb), trim(p_override_reason),
    auth.uid(), actor_role, p_idempotency_key, now() + interval '30 minutes'
  ) returning * into result;
  return result;
end;
$$;

create or replace function public.fn_record_ccp_log(
  p_idempotency_key uuid,
  p_checkpoint_name text,
  p_target_min numeric,
  p_target_max numeric,
  p_recorded_value numeric,
  p_is_compliant boolean,
  p_corrective_action text,
  p_production_batch_id uuid
)
returns public.hnm_ccp_logs
language plpgsql
security definer
set search_path = public
as $$
declare
  result public.hnm_ccp_logs;
begin
  if auth.uid() is null
     or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền ghi nhật ký CCP';
  end if;
  if p_idempotency_key is null
     or nullif(trim(p_checkpoint_name), '') is null
     or p_target_min is null
     or p_target_max is null
     or p_recorded_value is null
     or p_is_compliant is null
     or p_target_min > p_target_max then
    raise exception 'Thông tin nhật ký CCP không hợp lệ';
  end if;
  if (case p_checkpoint_name
      when 'Tủ đông B1 (Trữ đông)' then p_target_min <> -20 or p_target_max <> -18
      when 'Tủ mát sơ chế (Thịt/Rau)' then p_target_min <> 2 or p_target_max <> 8
      when 'Tủ mát lưu mẫu thức ăn' then p_target_min <> 2 or p_target_max <> 8
      when 'Nhiệt độ tâm thức ăn (Nấu chín)' then p_target_min <> 70 or p_target_max <> 100
      when 'Khu vực bảo quản khô' then p_target_min <> 18 or p_target_max <> 28
      else true
    end) then
    raise exception 'Điểm kiểm soát hoặc ngưỡng CCP không hợp lệ';
  end if;
  if p_is_compliant is distinct from (p_recorded_value between p_target_min and p_target_max) then
    raise exception 'Trạng thái đạt/không đạt không khớp với ngưỡng CCP';
  end if;
  if not p_is_compliant and nullif(trim(p_corrective_action), '') is null then
    raise exception 'Nhiệt độ không đạt chuẩn, bắt buộc ghi hành động khắc phục';
  end if;
  perform pg_advisory_xact_lock(2, hashtext(p_idempotency_key::text));
  select * into result
    from public.hnm_ccp_logs
    where idempotency_key = p_idempotency_key;
  if found then
    if result.checkpoint_name is distinct from trim(p_checkpoint_name)
       or result.target_min is distinct from p_target_min
       or result.target_max is distinct from p_target_max
       or result.recorded_value is distinct from p_recorded_value
       or result.is_compliant is distinct from p_is_compliant
       or result.corrective_action is distinct from (case when p_is_compliant then null else trim(p_corrective_action) end)
       or result.production_batch_id is distinct from p_production_batch_id then
      raise exception 'Idempotency key đã được dùng cho nội dung CCP khác';
    end if;
    return result;
  end if;

  if p_checkpoint_name = 'Nhiệt độ tâm thức ăn (Nấu chín)' then
    if p_production_batch_id is null or not exists (
      select 1 from public.production_batches
      where batch_id = p_production_batch_id
        and status in ('PENDING', 'PREPARING', 'PACKAGED')
    ) then
      raise exception 'CCP nhiệt độ món chín phải liên kết với mẻ Bếp B1 đang hoạt động';
    end if;
  end if;

  insert into public.hnm_ccp_logs (
    idempotency_key, checkpoint_name, target_min, target_max,
    recorded_value, is_compliant, corrective_action, recorded_by,
    production_batch_id
  ) values (
    p_idempotency_key, trim(p_checkpoint_name), p_target_min, p_target_max,
    p_recorded_value, p_is_compliant,
    case when p_is_compliant then null else trim(p_corrective_action) end,
    auth.uid(), p_production_batch_id
  ) returning * into result;
  return result;
end;
$$;

create or replace function public.fn_record_three_step_inspection(
  p_idempotency_key uuid,
  p_step_type integer,
  p_dish_name text,
  p_production_batch_id uuid,
  p_sample_box_code text,
  p_sample_weight_ml numeric,
  p_storage_temp numeric,
  p_inspector_signature text
)
returns public.hnm_three_step_inspections
language plpgsql
security definer
set search_path = public
as $$
declare
  result public.hnm_three_step_inspections;
begin
  if auth.uid() is null
     or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền ghi kiểm thực 3 bước';
  end if;
  if p_idempotency_key is null
     or p_step_type is null
     or p_step_type not between 1 and 3
     or nullif(trim(p_dish_name), '') is null
     or p_production_batch_id is null
     or nullif(trim(p_inspector_signature), '') is null
     or p_sample_weight_ml is null
     or p_storage_temp is null then
    raise exception 'Thông tin kiểm thực 3 bước không hợp lệ';
  end if;
  perform pg_advisory_xact_lock(2, hashtext(p_idempotency_key::text));
  select * into result
    from public.hnm_three_step_inspections
    where idempotency_key = p_idempotency_key;
  if found then
    if result.step_type is distinct from p_step_type
       or result.dish_name is distinct from trim(p_dish_name)
       or result.production_batch_id is distinct from p_production_batch_id
       or result.sample_box_code is distinct from nullif(trim(p_sample_box_code), '')
       or result.sample_weight_ml is distinct from p_sample_weight_ml
       or result.storage_temp is distinct from p_storage_temp
       or result.inspector_signature is distinct from trim(p_inspector_signature) then
      raise exception 'Idempotency key đã được dùng cho nội dung kiểm thực khác';
    end if;
    return result;
  end if;

  if not exists (
    select 1 from public.production_batches
    where batch_id = p_production_batch_id
      and dish_name = trim(p_dish_name)
      and status in ('PENDING', 'PREPARING', 'PACKAGED')
  ) then
    raise exception 'Mẻ Bếp B1 không tồn tại, món ăn không khớp hoặc mẻ đã kết thúc';
  end if;

  insert into public.hnm_three_step_inspections (
    idempotency_key, step_type, dish_name, production_batch_id,
    sample_box_code, sample_weight_ml, storage_temp, expiry_time,
    inspector_signature, status
  ) values (
    p_idempotency_key, p_step_type, trim(p_dish_name), p_production_batch_id,
    nullif(trim(p_sample_box_code), ''), p_sample_weight_ml, p_storage_temp,
    now() + interval '24 hours', trim(p_inspector_signature), 'Storing'
  ) returning * into result;
  return result;
end;
$$;

create or replace function public.fn_dispose_three_step_sample(
  p_inspection_id uuid,
  p_idempotency_key uuid
)
returns public.hnm_three_step_inspections
language plpgsql
security definer
set search_path = public
as $$
declare
  result public.hnm_three_step_inspections;
begin
  if auth.uid() is null
     or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền hủy mẫu kiểm thực';
  end if;
  if p_inspection_id is null or p_idempotency_key is null then
    raise exception 'Thiếu mã mẫu hoặc idempotency key';
  end if;

  perform pg_advisory_xact_lock(2, hashtext(p_idempotency_key::text));
  select * into result
    from public.hnm_three_step_inspections
    where disposal_idempotency_key = p_idempotency_key;
  if found then
    if result.id is distinct from p_inspection_id or result.status is distinct from 'Disposed' then
      raise exception 'Idempotency key đã được dùng cho thao tác khác';
    end if;
    return result;
  end if;

  update public.hnm_three_step_inspections
     set status = 'Disposed',
         disposal_idempotency_key = p_idempotency_key
   where id = p_inspection_id
   returning * into result;
  if result.id is null then
    raise exception 'Không tìm thấy mẫu kiểm thực';
  end if;
  return result;
end;
$$;

revoke all on function public.fn_record_ccp_log(uuid, text, numeric, numeric, numeric, boolean, text, uuid) from public;
revoke all on function public.fn_record_three_step_inspection(uuid, integer, text, uuid, text, numeric, numeric, text) from public;
revoke all on function public.fn_dispose_three_step_sample(uuid, uuid) from public;
revoke all on function public.fn_override_batch_qa_gate(uuid, text, text, uuid) from public;
grant execute on function public.fn_record_ccp_log(uuid, text, numeric, numeric, numeric, boolean, text, uuid) to authenticated;
grant execute on function public.fn_record_three_step_inspection(uuid, integer, text, uuid, text, numeric, numeric, text) to authenticated;
grant execute on function public.fn_dispose_three_step_sample(uuid, uuid) to authenticated;
grant execute on function public.fn_override_batch_qa_gate(uuid, text, text, uuid) to authenticated;

revoke insert, update, delete on public.hnm_ccp_logs from public, authenticated;
revoke insert, update, delete on public.hnm_three_step_inspections from public, authenticated;

create or replace function public.enforce_batch_delivery_qa()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  ccp_passed boolean;
  three_step_count integer;
  has_override boolean;
begin
  if new.status = 'DELIVERED' and old.status is distinct from new.status then
    select latest.is_compliant
      into ccp_passed
      from public.production_batches batch
      left join lateral (
        select log.is_compliant
        from public.hnm_ccp_logs log
        where log.production_batch_id = batch.batch_id
          and log.checkpoint_name = 'Nhiệt độ tâm thức ăn (Nấu chín)'
          and log.created_at >= batch.created_at
        order by log.created_at desc
        limit 1
      ) latest on true
     where batch.batch_id = new.batch_id;

    with latest_by_step as (
      select distinct on (step_type) step_type, status, expiry_time
      from public.hnm_three_step_inspections
      where production_batch_id = new.batch_id
      order by step_type, created_at desc
    )
    select count(*) into three_step_count
      from latest_by_step
     where status = 'Storing'
       and expiry_time > now();

    if not coalesce(ccp_passed, false) then
      select exists (
        select 1 from public.ccp_soft_gate_overrides
        where batch_id = new.batch_id
          and gate_type = 'CCP_TEMPERATURE'
          and expires_at > now()
          and consumed_at is null
      ) into has_override;
      if has_override then
        update public.ccp_soft_gate_overrides
           set consumed_at = now()
         where override_id = (
           select override_id from public.ccp_soft_gate_overrides
           where batch_id = new.batch_id
             and gate_type = 'CCP_TEMPERATURE'
             and expires_at > now()
             and consumed_at is null
           order by created_at desc
           limit 1
         );
      else
        raise exception 'DỪNG - BÁO NGAY - GHI LẠI: Mẻ sản xuất chưa có nhật ký CCP đạt';
      end if;
    end if;
    if coalesce(three_step_count, 0) < 3 then
      select exists (
        select 1 from public.ccp_soft_gate_overrides
        where batch_id = new.batch_id
          and gate_type = 'THREE_STEP_CHECK'
          and expires_at > now()
          and consumed_at is null
      ) into has_override;
      if has_override then
        update public.ccp_soft_gate_overrides
           set consumed_at = now()
         where override_id = (
           select override_id from public.ccp_soft_gate_overrides
           where batch_id = new.batch_id
             and gate_type = 'THREE_STEP_CHECK'
             and expires_at > now()
             and consumed_at is null
           order by created_at desc
           limit 1
         );
      else
        raise exception 'DỪNG - BÁO NGAY - GHI LẠI: Mẻ sản xuất chưa hoàn tất Kiểm thực 3 bước';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists enforce_batch_delivery_qa on public.production_batches;
create trigger enforce_batch_delivery_qa
before update of status, delivered_qty on public.production_batches
for each row execute function public.enforce_batch_delivery_qa();

drop function if exists public.fn_deliver_production_batch(uuid, numeric);

create or replace function public.fn_deliver_production_batch(
  p_batch_id uuid,
  p_delivered_qty numeric,
  p_idempotency_key uuid
)
returns public.production_batches
language plpgsql
security definer
set search_path = public
as $$
declare
  result public.production_batches;
begin
  if auth.uid() is null
     or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền bàn giao mẻ sản xuất';
  end if;

  if p_idempotency_key is null or coalesce(p_delivered_qty, 0) <= 0 then
    raise exception 'Số lượng bàn giao phải lớn hơn 0';
  end if;

  perform pg_advisory_xact_lock(2, hashtext(p_idempotency_key::text));
  select * into result from public.production_batches
   where delivery_idempotency_key = p_idempotency_key;
  if found then
    if result.batch_id is distinct from p_batch_id
       or result.delivered_qty is distinct from p_delivered_qty then
      raise exception 'Idempotency key đã được dùng cho một bàn giao khác';
    end if;
    return result;
  end if;

  update public.production_batches
     set status = 'DELIVERED',
         delivered_qty = p_delivered_qty,
         delivery_idempotency_key = p_idempotency_key
   where batch_id = p_batch_id
     and status <> 'DELIVERED'
   returning * into result;

  if result.batch_id is null then
    raise exception 'Không tìm thấy mẻ sản xuất';
  end if;
  return result;
end;
$$;

revoke all on function public.fn_deliver_production_batch(uuid, numeric, uuid) from public, anon;
grant execute on function public.fn_deliver_production_batch(uuid, numeric, uuid) to authenticated;

notify pgrst, 'reload schema';
