create table if not exists public.inventory_batches (
  id uuid primary key default gen_random_uuid(),
  batch_code text unique,
  ingredient_id text references public.ingredients(ingredient_id) on delete restrict,
  qty numeric(14,3) not null default 0 check (qty >= 0),
  expiry_date date,
  unit_cost numeric(14,2) default 0,
  received_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.inventory_batches add column if not exists batch_code text;
alter table public.inventory_batches add column if not exists ingredient_id text;
alter table public.inventory_batches add column if not exists qty numeric(14,3) default 0;
alter table public.inventory_batches add column if not exists expiry_date date;
alter table public.inventory_batches add column if not exists unit_cost numeric(14,2) default 0;
alter table public.inventory_batches add column if not exists received_at timestamptz default now();

create table if not exists public.stock_exports (
  id uuid primary key default gen_random_uuid(),
  export_code text unique,
  export_date date not null default current_date,
  export_type text not null default 'INTERNAL_B1',
  notes text,
  items jsonb not null default '[]'::jsonb,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

alter table public.stock_exports add column if not exists export_code text;
alter table public.stock_exports add column if not exists export_date date default current_date;
alter table public.stock_exports add column if not exists export_type text default 'INTERNAL_B1';
alter table public.stock_exports add column if not exists notes text;
alter table public.stock_exports add column if not exists items jsonb default '[]'::jsonb;
alter table public.stock_exports add column if not exists created_by uuid references auth.users(id);

alter table public.inventory_batches enable row level security;
alter table public.stock_exports enable row level security;

drop policy if exists "inventory_batches_authenticated" on public.inventory_batches;
create policy "inventory_batches_authenticated" on public.inventory_batches
for all to authenticated using (true) with check (true);

drop policy if exists "stock_exports_authenticated" on public.stock_exports;
create policy "stock_exports_authenticated" on public.stock_exports
for all to authenticated using (true) with check (true);

grant select, insert, update, delete on public.inventory_batches to authenticated;
grant select, insert, update, delete on public.stock_exports to authenticated;

drop function if exists public.fn_process_export(text, date, text, text, jsonb);

create function public.fn_process_export(
  p_export_code text,
  p_export_date date,
  p_export_type text,
  p_notes text,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_export_id uuid;
  v_item jsonb;
  v_ingredient_id text;
  v_quantity numeric;
  v_remaining numeric;
  v_batch record;
  v_total numeric;
begin
  if auth.uid() is null then
    raise exception 'Yêu cầu đăng nhập';
  end if;

  for v_item in select value from jsonb_array_elements(coalesce(p_items, '[]'::jsonb))
  loop
    v_ingredient_id := v_item->>'ingredient_id';
    v_quantity := nullif(v_item->>'quantity', '')::numeric;
    if v_ingredient_id is null or coalesce(v_quantity, 0) <= 0 then
      raise exception 'Nguyên liệu hoặc số lượng không hợp lệ';
    end if;
    select coalesce(sum(qty), 0)
      into v_total
    from public.inventory_batches
    where ingredient_id = v_ingredient_id
      and qty > 0
      and (expiry_date is null or expiry_date >= p_export_date);
    if v_total < v_quantity then
      raise exception 'Không đủ tồn khả dụng FEFO cho nguyên liệu %', v_ingredient_id;
    end if;
  end loop;

  insert into public.stock_exports (
    export_code, export_date, export_type, notes, items, created_by
  ) values (
    p_export_code, p_export_date, p_export_type, p_notes, p_items, auth.uid()
  ) returning id into v_export_id;

  for v_item in select value from jsonb_array_elements(coalesce(p_items, '[]'::jsonb))
  loop
    v_ingredient_id := v_item->>'ingredient_id';
    v_remaining := nullif(v_item->>'quantity', '')::numeric;

    for v_batch in
      select id, qty
      from public.inventory_batches
      where ingredient_id = v_ingredient_id
        and qty > 0
        and (expiry_date is null or expiry_date >= p_export_date)
      order by expiry_date asc nulls last, received_at asc, id asc
      for update
    loop
      exit when v_remaining <= 0;
      if v_batch.qty >= v_remaining then
        update public.inventory_batches set qty = qty - v_remaining where id = v_batch.id;
        v_remaining := 0;
      else
        v_remaining := v_remaining - v_batch.qty;
        update public.inventory_batches set qty = 0 where id = v_batch.id;
      end if;
    end loop;
  end loop;

  return v_export_id;
end;
$$;

revoke execute on function public.fn_process_export(text, date, text, text, jsonb) from public;
grant execute on function public.fn_process_export(text, date, text, text, jsonb) to authenticated;

notify pgrst, 'reload schema';
