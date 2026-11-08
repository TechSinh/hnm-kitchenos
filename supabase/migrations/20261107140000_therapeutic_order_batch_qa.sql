do $$
begin
  if to_regclass('public.hnm_therapeutic_orders') is null then
    raise exception 'hnm_therapeutic_orders must exist before therapeutic batch integration';
  end if;
  if to_regclass('public.production_batches') is null
     or to_regclass('public.dishes') is null
     or to_regclass('auth.users') is null
     or to_regprocedure('public.get_user_role(uuid)') is null then
    raise exception 'Therapeutic batch integration is missing a required base table or role function';
  end if;
end;
$$;

do $$
declare
  v_missing_columns text;
begin
  select string_agg(format('%s.%s.%s (%s)', expected_column.schema_name, expected_column.table_name, expected_column.column_name, expected_column.udt_name), ', ')
    into v_missing_columns
    from (values
      ('public', 'hnm_therapeutic_orders', 'id', 'uuid'),
      ('public', 'hnm_therapeutic_orders', 'order_date', 'date'),
      ('public', 'hnm_therapeutic_orders', 'meal_session', 'text'),
      ('public', 'hnm_therapeutic_orders', 'diet_code', 'text'),
      ('public', 'hnm_therapeutic_orders', 'status', 'text'),
      ('public', 'production_batches', 'batch_id', 'uuid'),
      ('public', 'production_batches', 'dish_name', 'text'),
      ('public', 'production_batches', 'target_qty', 'numeric'),
      ('public', 'production_batches', 'delivered_qty', 'numeric'),
      ('public', 'production_batches', 'status', 'text'),
      ('public', 'production_batches', 'batch_date', 'date'),
      ('public', 'production_batches', 'created_at', 'timestamptz'),
      ('public', 'dishes', 'id', 'uuid'),
      ('public', 'dishes', 'dish_name', 'text'),
      ('public', 'dishes', 'name', 'text'),
      ('public', 'dishes', 'status', 'text')
    ) as expected_column(schema_name, table_name, column_name, udt_name)
    left join information_schema.columns actual
      on actual.table_schema = expected_column.schema_name
     and actual.table_name = expected_column.table_name
     and actual.column_name = expected_column.column_name
     and (actual.udt_name = expected_column.udt_name
       or (expected_column.udt_name = 'text' and actual.udt_name = 'varchar'))
   where actual.column_name is null;

  if v_missing_columns is not null then
    raise exception 'Therapeutic batch integration schema mismatch: %', v_missing_columns;
  end if;
end;
$$;

alter table public.production_batches
  add column if not exists quantity numeric,
  add column if not exists updated_at timestamptz not null default now();

do $$
declare
  constraint_definition text;
begin
  if exists (
    select 1 from pg_constraint c
    join pg_attribute a on a.attrelid = c.conrelid and a.attname = 'status'
    where c.conrelid = 'public.production_batches'::regclass
      and c.contype = 'c' and a.attnum = any(c.conkey)
      and c.conname <> 'production_batches_status_check'
  ) then
    raise exception 'Production batch status has additional constraints requiring manual review';
  end if;
  select pg_get_constraintdef(oid) into constraint_definition
    from pg_constraint
   where conrelid = 'public.production_batches'::regclass
     and conname = 'production_batches_status_check' and contype = 'c';
  if constraint_definition is not null then
    if constraint_definition <> 'CHECK (((status)::text = ANY ((ARRAY[''PENDING''::character varying, ''PREPARING''::character varying, ''PACKAGED''::character varying, ''DELIVERED''::character varying])::text[])))' then
      raise exception 'Production batch status constraint requires manual review';
    end if;
    alter table public.production_batches drop constraint production_batches_status_check;
    alter table public.production_batches add constraint production_batches_status_check
      check (status in ('PENDING', 'PREPARING', 'PACKAGED', 'DELIVERED', 'CANCELLED'));
  end if;
end;
$$;

alter table public.production_batches
  add column if not exists therapeutic_meal_session text,
  add column if not exists therapeutic_diet_code text,
  add column if not exists therapeutic_recipe_id uuid,
  add column if not exists therapeutic_group_revision integer not null default 1;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'production_batches_therapeutic_recipe_id_fkey'
      and conrelid = 'public.production_batches'::regclass
  ) then
    alter table public.production_batches
      add constraint production_batches_therapeutic_recipe_id_fkey
      foreign key (therapeutic_recipe_id) references public.dishes(id) on delete restrict;
  end if;
end;
$$;

alter table public.hnm_therapeutic_orders
  add column if not exists production_batch_id uuid;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'hnm_therapeutic_orders_production_batch_id_fkey'
      and conrelid = 'public.hnm_therapeutic_orders'::regclass
  ) then
    alter table public.hnm_therapeutic_orders
      add constraint hnm_therapeutic_orders_production_batch_id_fkey
      foreign key (production_batch_id) references public.production_batches(batch_id) on delete restrict;
  end if;
end;
$$;

create unique index if not exists production_batches_therapeutic_group_idx
  on public.production_batches (
    batch_date,
    therapeutic_meal_session,
    therapeutic_diet_code,
    therapeutic_group_revision
  )
  where therapeutic_recipe_id is not null;

create index if not exists hnm_therapeutic_orders_production_batch_idx
  on public.hnm_therapeutic_orders(production_batch_id, status);

create table if not exists public.therapeutic_delivery_requests (
  idempotency_key uuid primary key,
  batch_id uuid not null references public.production_batches(batch_id) on delete restrict,
  order_ids uuid[] not null,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

alter table public.therapeutic_delivery_requests enable row level security;
revoke all on public.therapeutic_delivery_requests from public, anon, authenticated;

create table if not exists public.therapeutic_status_requests (
  idempotency_key uuid primary key,
  batch_id uuid not null references public.production_batches(batch_id) on delete restrict,
  order_ids uuid[] not null,
  target_status text not null check (target_status in ('PREPARING', 'PACKAGED')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

alter table public.therapeutic_status_requests enable row level security;
revoke all on public.therapeutic_status_requests from public, anon, authenticated;

create or replace function public.protect_therapeutic_batch()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if pg_trigger_depth() = 1
     and current_setting('hnm.therapeutic_delivery_rpc', true) is distinct from 'on'
     and (
       (tg_op <> 'INSERT' and old.therapeutic_recipe_id is not null)
       or (tg_op <> 'DELETE' and new.therapeutic_recipe_id is not null)
     ) then
    raise exception 'Mẻ lâm sàng chỉ được thay đổi qua quy trình y lệnh Bếp B1';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_therapeutic_batch on public.production_batches;
create trigger protect_therapeutic_batch
before insert or update or delete on public.production_batches
for each row execute function public.protect_therapeutic_batch();

create or replace function public.assign_therapeutic_order_batch()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_recipe_count integer;
  v_recipe_id uuid;
  v_recipe_name text;
  v_batch public.production_batches%rowtype;
  v_target_qty integer;
  v_revision integer;
  v_group_changed boolean := false;
begin
  if tg_op = 'INSERT'
     and upper(coalesce(new.status, '')) <> 'PENDING' then
    raise exception 'Y lệnh mới phải bắt đầu ở trạng thái chờ Bếp B1';
  end if;

  if tg_op = 'UPDATE'
     and old.status is distinct from new.status
     and current_setting('hnm.therapeutic_status_rpc', true) is distinct from 'on'
     and current_setting('hnm.therapeutic_delivery_rpc', true) is distinct from 'on' then
    raise exception 'Trạng thái y lệnh chỉ được chuyển qua quy trình Bếp B1';
  end if;

  if tg_op = 'UPDATE'
     and lower(coalesce(old.status, '')) = 'delivered'
     and lower(coalesce(new.status, '')) <> 'delivered' then
    raise exception 'Y lệnh đã giao không thể quay lại trạng thái trước';
  end if;

  if tg_op = 'UPDATE' and old.production_batch_id is not null then
    select * into v_batch
      from public.production_batches
     where batch_id = old.production_batch_id
     for update;
    if found
       and (v_batch.status <> 'PENDING' or coalesce(v_batch.delivered_qty, 0) > 0)
       and (
         old.order_date is distinct from new.order_date
         or old.meal_session is distinct from new.meal_session
         or old.diet_code is distinct from new.diet_code
         or lower(coalesce(new.status, '')) in ('cancelled', 'canceled')
       ) then
      raise exception 'Không thể đổi ngày, buổi, chế độ ăn hoặc hủy y lệnh sau khi mẻ bắt đầu';
    end if;
    if found and (v_batch.status <> 'PENDING' or coalesce(v_batch.delivered_qty, 0) > 0) then
      if new.production_batch_id is distinct from old.production_batch_id then
        raise exception 'Không thể đổi mẻ của y lệnh sau khi mẻ bắt đầu';
      end if;
      return new;
    end if;
  end if;

  if lower(coalesce(new.status, '')) = 'delivered'
     and current_setting('hnm.therapeutic_delivery_rpc', true) is distinct from 'on'
     and (tg_op = 'INSERT' or old.status is distinct from new.status) then
    raise exception 'Xác nhận giao suất lâm sàng phải đi qua cổng QA Bếp B1';
  end if;

  if new.order_date is null
     or nullif(new.meal_session, '') is null
     or nullif(new.diet_code, '') is null
     or lower(coalesce(new.status, '')) in ('cancelled', 'canceled') then
    new.production_batch_id := null;
    return new;
  end if;

  select count(*)
    into v_recipe_count
    from public.dishes dish
   where dish.status = 'ACTIVE'
     and (dish.dish_name = new.diet_code or dish.name = new.diet_code);

  if v_recipe_count <> 1 then
    new.production_batch_id := null;
    return new;
  end if;

  select dish.id, coalesce(nullif(dish.dish_name, ''), dish.name)
    into v_recipe_id, v_recipe_name
    from public.dishes dish
   where dish.status = 'ACTIVE'
     and (dish.dish_name = new.diet_code or dish.name = new.diet_code)
   limit 1;

  if tg_op = 'UPDATE' then
    v_group_changed := old.order_date is distinct from new.order_date
      or old.meal_session is distinct from new.meal_session
      or old.diet_code is distinct from new.diet_code;
    if old.production_batch_id is not null
       and not v_group_changed
       and old.production_batch_id = new.production_batch_id then
      select * into v_batch
        from public.production_batches
       where batch_id = old.production_batch_id;
      if found and (v_batch.status <> 'PENDING' or coalesce(v_batch.delivered_qty, 0) > 0) then
        if v_batch.therapeutic_recipe_id is distinct from v_recipe_id then
          raise exception 'Không thể đổi công thức của mẻ lâm sàng đã bắt đầu';
        end if;
        return new;
      end if;
    end if;
  end if;

  perform pg_advisory_xact_lock(
    4,
    hashtext(new.order_date::text || '|' || new.meal_session || '|' || new.diet_code)
  );

  select * into v_batch
    from public.production_batches
   where batch_date = new.order_date
     and therapeutic_meal_session = new.meal_session
     and therapeutic_diet_code = new.diet_code
     and therapeutic_recipe_id is not null
     and status = 'PENDING'
   order by therapeutic_group_revision desc
   limit 1
   for update;

  if found then
    select count(*)::integer
      into v_target_qty
      from public.hnm_therapeutic_orders existing
     where existing.production_batch_id = v_batch.batch_id
       and existing.id is distinct from new.id
       and lower(coalesce(existing.status, '')) not in ('cancelled', 'canceled');

    if lower(coalesce(new.status, '')) not in ('cancelled', 'canceled') then
      v_target_qty := v_target_qty + 1;
    end if;

    if v_target_qty = 0 then
      update public.production_batches
         set status = 'CANCELLED',
             updated_at = now()
       where batch_id = v_batch.batch_id;
      new.production_batch_id := v_batch.batch_id;
      return new;
    end if;

    if v_batch.therapeutic_recipe_id is distinct from v_recipe_id then
      raise exception 'Tên chế độ ăn khớp nhiều công thức khác nhau trong mẻ';
    end if;

    update public.production_batches
       set target_qty = v_target_qty,
           quantity = v_target_qty,
           updated_at = now()
     where batch_id = v_batch.batch_id;
    new.production_batch_id := v_batch.batch_id;
    return new;
  end if;

  if lower(coalesce(new.status, '')) in ('cancelled', 'canceled') then
    new.production_batch_id := null;
    return new;
  end if;

  select coalesce(max(therapeutic_group_revision), 0) + 1
    into v_revision
    from public.production_batches
   where batch_date = new.order_date
     and therapeutic_meal_session = new.meal_session
     and therapeutic_diet_code = new.diet_code;

  insert into public.production_batches (
    dish_name,
    target_qty,
    quantity,
    status,
    batch_date,
    therapeutic_meal_session,
    therapeutic_diet_code,
    therapeutic_recipe_id,
    therapeutic_group_revision
  )
  values (
    v_recipe_name,
    1,
    1,
    'PENDING',
    new.order_date,
    new.meal_session,
    new.diet_code,
    v_recipe_id,
    v_revision
  )
  returning * into v_batch;

  new.production_batch_id := v_batch.batch_id;
  return new;
end;
$$;

create or replace function public.refresh_therapeutic_batch_target()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_target_qty integer;
  v_old_batch_id uuid;
begin
  v_old_batch_id := old.production_batch_id;
  if v_old_batch_id is null then
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;
  if tg_op = 'UPDATE' then
    if old.production_batch_id is not distinct from new.production_batch_id
       and lower(coalesce(old.status, '')) not in ('cancelled', 'canceled')
       and lower(coalesce(new.status, '')) not in ('cancelled', 'canceled') then
      return new;
    end if;
  end if;

  select count(*)::integer
    into v_target_qty
    from public.hnm_therapeutic_orders
   where production_batch_id = v_old_batch_id
     and lower(coalesce(status, '')) not in ('cancelled', 'canceled');

  if v_target_qty = 0 then
    update public.production_batches
       set status = 'CANCELLED',
           updated_at = now()
     where batch_id = v_old_batch_id
       and status = 'PENDING';
  else
    update public.production_batches
       set target_qty = v_target_qty,
           quantity = v_target_qty,
           updated_at = now()
     where batch_id = v_old_batch_id
       and status = 'PENDING';
  end if;

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

create or replace function public.protect_delivered_therapeutic_order()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_batch_status text;
  v_batch_delivered_qty numeric;
begin
  if lower(coalesce(old.status, '')) = 'delivered' then
    raise exception 'Không thể xóa y lệnh đã giao';
  end if;
  if old.production_batch_id is not null then
    select status, delivered_qty
      into v_batch_status, v_batch_delivered_qty
      from public.production_batches
     where batch_id = old.production_batch_id
     for update;
    if found and (v_batch_status <> 'PENDING' or coalesce(v_batch_delivered_qty, 0) > 0) then
      raise exception 'Không thể xóa y lệnh sau khi mẻ Bếp B1 bắt đầu';
    end if;
  end if;
  return old;
end;
$$;

create or replace function public.sync_therapeutic_batch_status()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_batch_id uuid := coalesce(new.production_batch_id, old.production_batch_id);
  v_status text;
  v_total integer;
begin
  if v_batch_id is null then
    return new;
  end if;

  select count(*)::integer,
         case
           when bool_and(lower(coalesce(status, '')) = 'delivered') then 'DELIVERED'
           when bool_and(lower(coalesce(status, '')) in ('delivered', 'packaged')) then 'PACKAGED'
           when bool_or(upper(coalesce(status, '')) in ('PROCESSING', 'PREPARING')) then 'PREPARING'
           else 'PENDING'
         end
    into v_total, v_status
    from public.hnm_therapeutic_orders
   where production_batch_id = v_batch_id
     and lower(coalesce(status, '')) not in ('cancelled', 'canceled');

  if v_total > 0 then
    update public.production_batches
       set status = v_status,
           updated_at = now()
     where batch_id = v_batch_id
       and therapeutic_recipe_id is not null
       and status <> 'CANCELLED';
  end if;
  return new;
end;
$$;

drop trigger if exists assign_therapeutic_order_batch on public.hnm_therapeutic_orders;
create trigger assign_therapeutic_order_batch
before insert or update on public.hnm_therapeutic_orders
for each row execute function public.assign_therapeutic_order_batch();

drop trigger if exists protect_delivered_therapeutic_order on public.hnm_therapeutic_orders;
create trigger protect_delivered_therapeutic_order
before delete on public.hnm_therapeutic_orders
for each row execute function public.protect_delivered_therapeutic_order();

drop trigger if exists refresh_therapeutic_batch_target on public.hnm_therapeutic_orders;
create trigger refresh_therapeutic_batch_target
after update or delete on public.hnm_therapeutic_orders
for each row execute function public.refresh_therapeutic_batch_target();

drop trigger if exists sync_therapeutic_batch_status on public.hnm_therapeutic_orders;
create trigger sync_therapeutic_batch_status
after insert or update of status on public.hnm_therapeutic_orders
for each row execute function public.sync_therapeutic_batch_status();

update public.hnm_therapeutic_orders
   set production_batch_id = null
 where production_batch_id is null
   and lower(coalesce(status, '')) not in ('delivered', 'cancelled', 'canceled');

create or replace function public.fn_update_therapeutic_order_status(
  p_batch_id uuid,
  p_order_ids uuid[],
  p_target_status text,
  p_idempotency_key uuid
)
returns uuid[]
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_order_ids uuid[];
  v_existing public.therapeutic_status_requests%rowtype;
  v_batch public.production_batches%rowtype;
  v_order_count integer;
begin
  if v_user_id is null
     or coalesce(public.get_user_role(v_user_id), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền cập nhật trạng thái y lệnh';
  end if;
  if p_batch_id is null
     or p_idempotency_key is null
     or coalesce(cardinality(p_order_ids), 0) = 0
     or p_target_status is null
     or p_target_status not in ('PREPARING', 'PACKAGED') then
    raise exception 'Mẻ, y lệnh, trạng thái và khóa chống trùng không hợp lệ';
  end if;

  select array_agg(order_id order by order_id)
    into v_order_ids
    from (select distinct unnest(p_order_ids) as order_id) selected;
  if cardinality(v_order_ids) <> cardinality(p_order_ids) then
    raise exception 'Danh sách y lệnh có mã trùng';
  end if;

  perform pg_advisory_xact_lock(6, hashtext(p_idempotency_key::text));
  select * into v_existing
    from public.therapeutic_status_requests
   where idempotency_key = p_idempotency_key;
  if found then
    if v_existing.batch_id is distinct from p_batch_id
       or v_existing.order_ids is distinct from v_order_ids
       or v_existing.target_status is distinct from p_target_status
       or v_existing.created_by is distinct from v_user_id then
      raise exception 'Khóa chống trùng đã được dùng cho cập nhật khác';
    end if;
    return v_existing.order_ids;
  end if;

  select * into v_batch
    from public.production_batches
   where batch_id = p_batch_id
     and therapeutic_recipe_id is not null
   for update;
  if not found then
    raise exception 'Không tìm thấy mẻ lâm sàng có công thức khớp chính xác';
  end if;

  select count(*)::integer
    into v_order_count
    from public.hnm_therapeutic_orders orders
   where orders.id = any(v_order_ids)
     and orders.production_batch_id = p_batch_id
     and case
       when p_target_status = 'PREPARING'
       then upper(coalesce(orders.status, '')) = 'PENDING'
       else upper(coalesce(orders.status, '')) in ('PROCESSING', 'PREPARING')
     end;
  if v_order_count <> cardinality(v_order_ids) then
    raise exception 'Các y lệnh không thuộc đúng mẻ hoặc không ở trạng thái chuyển tiếp hợp lệ';
  end if;

  perform set_config('hnm.therapeutic_status_rpc', 'on', true);
  update public.hnm_therapeutic_orders
     set status = case when p_target_status = 'PREPARING' then 'Processing' else 'PACKAGED' end
   where id = any(v_order_ids)
     and production_batch_id = p_batch_id;

  perform set_config('hnm.therapeutic_status_rpc', 'off', true);

  insert into public.therapeutic_status_requests (
    idempotency_key, batch_id, order_ids, target_status, created_by
  )
  values (p_idempotency_key, p_batch_id, v_order_ids, p_target_status, v_user_id);

  return v_order_ids;
end;
$$;

create or replace function public.fn_deliver_therapeutic_orders(
  p_batch_id uuid,
  p_order_ids uuid[],
  p_idempotency_key uuid
)
returns uuid[]
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_order_ids uuid[];
  v_existing public.therapeutic_delivery_requests%rowtype;
  v_batch public.production_batches%rowtype;
  v_delivery_count integer;
  v_status_after_delivery text;
begin
  if v_user_id is null
     or coalesce(public.get_user_role(v_user_id), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền bàn giao suất ăn lâm sàng';
  end if;
  if p_batch_id is null or p_idempotency_key is null or coalesce(cardinality(p_order_ids), 0) = 0 then
    raise exception 'Mẻ, danh sách y lệnh và khóa chống trùng là bắt buộc';
  end if;

  select array_agg(order_id order by order_id)
    into v_order_ids
    from (select distinct unnest(p_order_ids) as order_id) selected;
  if cardinality(v_order_ids) <> cardinality(p_order_ids) then
    raise exception 'Danh sách y lệnh có mã trùng';
  end if;

  perform pg_advisory_xact_lock(5, hashtext(p_idempotency_key::text));
  select * into v_existing
    from public.therapeutic_delivery_requests
   where idempotency_key = p_idempotency_key;
  if found then
    if v_existing.batch_id is distinct from p_batch_id
       or v_existing.order_ids is distinct from v_order_ids
       or v_existing.created_by is distinct from v_user_id then
      raise exception 'Khóa chống trùng đã được dùng cho lần bàn giao khác';
    end if;
    return v_existing.order_ids;
  end if;

  select * into v_batch
    from public.production_batches
   where batch_id = p_batch_id
     and therapeutic_recipe_id is not null
   for update;
  if not found then
    raise exception 'Không tìm thấy mẻ lâm sàng có công thức khớp chính xác';
  end if;
  if v_batch.status <> 'PACKAGED' then
    raise exception 'Mẻ lâm sàng phải ở trạng thái đã đóng gói trước khi bàn giao';
  end if;
  if not exists (
    select 1
      from pg_trigger trigger_row
     where trigger_row.tgrelid = 'public.production_batches'::regclass
       and trigger_row.tgname = 'enforce_batch_delivery_qa'
       and trigger_row.tgenabled in ('O', 'A')
       and not trigger_row.tgisinternal
       and trigger_row.tgfoid = to_regprocedure('public.enforce_batch_delivery_qa()')
  ) then
    raise exception 'Chưa cài đặt hoặc chưa bật cổng QA cho mẻ Bếp B1';
  end if;

  select count(*)::integer
    into v_delivery_count
    from public.hnm_therapeutic_orders orders
   where orders.id = any(v_order_ids)
     and orders.production_batch_id = p_batch_id
     and upper(coalesce(orders.status, '')) = 'PACKAGED';
  if v_delivery_count <> cardinality(v_order_ids) then
    raise exception 'Mọi y lệnh phải thuộc đúng mẻ và ở trạng thái đã đóng gói';
  end if;
  if coalesce(v_batch.delivered_qty, 0) + v_delivery_count > v_batch.target_qty then
    raise exception 'Số suất bàn giao vượt số lượng của mẻ';
  end if;

  perform set_config('hnm.therapeutic_delivery_rpc', 'on', true);
  update public.hnm_therapeutic_orders
     set status = 'Delivered'
   where id = any(v_order_ids)
     and production_batch_id = p_batch_id;

  update public.production_batches
     set delivered_qty = coalesce(delivered_qty, 0) + v_delivery_count,
         status = 'DELIVERED',
         updated_at = now()
   where batch_id = p_batch_id;

  select case
           when bool_and(lower(coalesce(status, '')) = 'delivered') then 'DELIVERED'
           when bool_and(lower(coalesce(status, '')) in ('delivered', 'packaged')) then 'PACKAGED'
           when bool_or(upper(coalesce(status, '')) in ('PROCESSING', 'PREPARING')) then 'PREPARING'
           else 'PENDING'
         end
    into v_status_after_delivery
    from public.hnm_therapeutic_orders
   where production_batch_id = p_batch_id
     and lower(coalesce(status, '')) not in ('cancelled', 'canceled');

  update public.production_batches
     set status = v_status_after_delivery,
         updated_at = now()
   where batch_id = p_batch_id
     and therapeutic_recipe_id is not null
     and status is distinct from v_status_after_delivery;

  perform set_config('hnm.therapeutic_delivery_rpc', 'off', true);

  insert into public.therapeutic_delivery_requests (idempotency_key, batch_id, order_ids, created_by)
  values (p_idempotency_key, p_batch_id, v_order_ids, v_user_id);

  return v_order_ids;
end;
$$;

revoke all on function public.fn_deliver_therapeutic_orders(uuid, uuid[], uuid) from public, anon;
revoke all on function public.fn_update_therapeutic_order_status(uuid, uuid[], text, uuid) from public, anon;
grant execute on function public.fn_deliver_therapeutic_orders(uuid, uuid[], uuid) to authenticated;
grant execute on function public.fn_update_therapeutic_order_status(uuid, uuid[], text, uuid) to authenticated;

notify pgrst, 'reload schema';
