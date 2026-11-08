-- Không tự đổi mã nghiệp vụ sang UUID mới: dữ liệu không hợp lệ cần được đối soát trước.
do $$
declare
  ingredient_type text;
  batch_type text;
  fk record;
  invalid_count bigint;
begin
  select udt_name into ingredient_type from information_schema.columns
    where table_schema='public' and table_name='ingredients' and column_name='ingredient_id';
  select udt_name into batch_type from information_schema.columns
    where table_schema='public' and table_name='inventory_batches' and column_name='ingredient_id';
  if ingredient_type = 'uuid' and batch_type = 'uuid' then return; end if;
  if ingredient_type not in ('text','varchar') or batch_type not in ('text','varchar') then
    raise exception 'Không thể chuyển mã nguyên liệu: kiểu cột không tương thích';
  end if;
  select count(*) into invalid_count from public.ingredients
    where ingredient_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
  if invalid_count > 0 then
    raise exception 'Có % mã nguyên liệu không phải UUID; cần đối soát dữ liệu trước khi chuyển', invalid_count;
  end if;
  if exists (select 1 from public.ingredients group by lower(ingredient_id) having count(*) > 1) then
    raise exception 'Mã nguyên liệu trùng khi chuyển sang UUID';
  end if;
  if exists (
    select 1 from public.inventory_batches
    where ingredient_id is not null and ingredient_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  ) then raise exception 'Mã nguyên liệu trong lô không phải UUID'; end if;
  if exists (
    select 1 from pg_constraint c
    where c.contype='f' and c.confrelid='public.ingredients'::regclass
      and c.conrelid <> 'public.inventory_batches'::regclass
  ) then raise exception 'Có khóa ngoại nguyên liệu khác cần đối soát trước khi chuyển UUID'; end if;
  for fk in
    select conname, pg_get_constraintdef(oid) as definition from pg_constraint
    where contype='f' and conrelid='public.inventory_batches'::regclass
      and confrelid='public.ingredients'::regclass
  loop
    execute format('alter table public.inventory_batches drop constraint %I', fk.conname);
    execute format('alter table public.ingredients alter column ingredient_id type uuid using ingredient_id::uuid');
    execute format('alter table public.inventory_batches alter column ingredient_id type uuid using ingredient_id::uuid');
    execute format('alter table public.inventory_batches add constraint %I %s', fk.conname, fk.definition);
    ingredient_type := 'uuid';
  end loop;
  if ingredient_type <> 'uuid' then
    alter table public.ingredients alter column ingredient_id type uuid using ingredient_id::uuid;
    alter table public.inventory_batches alter column ingredient_id type uuid using ingredient_id::uuid;
  end if;
end $$;
