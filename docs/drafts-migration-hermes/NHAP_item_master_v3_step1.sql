-- NHAP (chưa phải migration, chưa có timestamp). Master SKU v3 - Bước 1: chỉ THÊM bảng/cột, không sửa dữ liệu, không đổi khóa chính.
-- Idempotent. CHƯA apply lên production. Hoàn tác: NHAP_item_master_v3_step1_rollback.sql

create table if not exists public.item_master (
  id          uuid primary key default gen_random_uuid(),
  sku_code    text not null unique,
  line        text not null check (line in ('RM','AC','FB','RT','MD')),
  group_code  text not null,
  name        text not null,
  base_unit   text not null,
  status      text not null default 'DRAFT' check (status in ('DRAFT','ACTIVE','RETIRED')),
  legacy_codes jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  -- Định dạng: {DÒNG}-{NHÓM 2 chữ}-{SỐ 3 chữ số}-{ĐƠN VỊ 2-4 chữ}, ví dụ RM-PR-003-KG
  constraint item_master_sku_format
    check (sku_code ~ '^(RM|AC|FB|RT|MD)-[A-Z]{2}-[0-9]{3}-[A-Z]{2,4}$'),
  constraint item_master_line_matches_sku
    check (split_part(sku_code, '-', 1) = line),
  constraint item_master_group_matches_sku
    check (split_part(sku_code, '-', 2) = group_code)
);

-- Đơn vị quy đổi về base_unit (ví dụ 1 THUNG = 10 KG). Hệ số [CẦN XÁC NHẬN] khi nạp dữ liệu.
create table if not exists public.item_master_units (
  item_master_id uuid not null references public.item_master(id) on delete cascade,
  unit           text not null,
  factor_to_base numeric(18,6) not null check (factor_to_base > 0),
  primary key (item_master_id, unit)
);

-- Không cho đổi mã/dòng sau khi đã rời DRAFT (mã không bao giờ tái sử dụng).
create or replace function public.trg_item_master_guard()
returns trigger language plpgsql
security definer set search_path = public, pg_temp
as $$
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' and old.status <> 'DRAFT'
     and (new.sku_code is distinct from old.sku_code or new.line is distinct from old.line) then
    raise exception 'Không được đổi sku_code/line của mã đã ACTIVE/RETIRED (%).', old.sku_code;
  end if;
  return new;
end;
$$;

drop trigger if exists item_master_guard on public.item_master;
create trigger item_master_guard before update on public.item_master
for each row execute function public.trg_item_master_guard();

-- Cột trỏ về Master ở các bảng cũ (nullable, chưa NOT NULL).
do $$ begin
  if to_regclass('public.ingredients') is not null then
    alter table public.ingredients add column if not exists master_sku_id uuid references public.item_master(id);
    create index if not exists ingredients_master_sku_id_idx on public.ingredients(master_sku_id);
  end if;
  if to_regclass('public.products') is not null then
    alter table public.products add column if not exists master_sku_id uuid references public.item_master(id);
    create index if not exists products_master_sku_id_idx on public.products(master_sku_id);
  end if;
  if to_regclass('public.hnm_supermarket_items') is not null then
    alter table public.hnm_supermarket_items add column if not exists master_sku_id uuid references public.item_master(id);
    create index if not exists hnm_supermarket_items_master_sku_id_idx on public.hnm_supermarket_items(master_sku_id);
  end if;
end $$;

-- RLS: chỉ đọc cho người đăng nhập; ghi qua service role / RPC sau này. Không mở quyền anon.
alter table public.item_master enable row level security;
alter table public.item_master_units enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='item_master' and policyname='item_master_select_authenticated') then
    create policy item_master_select_authenticated on public.item_master
      for select to authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='item_master_units' and policyname='item_master_units_select_authenticated') then
    create policy item_master_units_select_authenticated on public.item_master_units
      for select to authenticated using (true);
  end if;
end $$;

revoke all on public.item_master from anon;
revoke all on public.item_master_units from anon;
grant select on public.item_master to authenticated;
grant select on public.item_master_units to authenticated;

do $$ begin
  if to_regprocedure('public.trg_item_master_guard()') is not null then
    execute 'revoke all on function public.trg_item_master_guard() from public, anon, authenticated';
  end if;
end $$;
