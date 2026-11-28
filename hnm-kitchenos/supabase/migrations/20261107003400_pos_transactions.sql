alter table public.products add column if not exists selling_price numeric(14,2) default 0;

update public.products
set selling_price = coalesce(product_price, price, 0)
where selling_price is null or selling_price = 0;

create table if not exists public.sales_transactions (
  id uuid primary key default gen_random_uuid(),
  transaction_code text unique,
  items_json jsonb not null default '[]'::jsonb,
  method text not null default 'CASH' check (method in ('CASH', 'QR_TRANSFER')),
  total_gross_amount numeric(14,2) not null default 0 check (total_gross_amount >= 0),
  amount_collected numeric(14,2) not null default 0 check (amount_collected >= 0),
  customer_type text not null default 'RETAIL',
  status text not null default 'COMPLETED',
  floor smallint,
  location text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

alter table public.sales_transactions add column if not exists transaction_code text;
alter table public.sales_transactions add column if not exists items_json jsonb default '[]'::jsonb;
alter table public.sales_transactions add column if not exists method text default 'CASH';
alter table public.sales_transactions add column if not exists total_gross_amount numeric(14,2) default 0;
alter table public.sales_transactions add column if not exists amount_collected numeric(14,2) default 0;
alter table public.sales_transactions add column if not exists customer_type text default 'RETAIL';
alter table public.sales_transactions add column if not exists status text default 'COMPLETED';
alter table public.sales_transactions add column if not exists floor smallint;
alter table public.sales_transactions add column if not exists location text;
alter table public.sales_transactions add column if not exists created_by uuid references auth.users(id);

alter table public.products enable row level security;
alter table public.sales_transactions enable row level security;

drop policy if exists "sales_transactions_authenticated" on public.sales_transactions;
create policy "sales_transactions_authenticated"
on public.sales_transactions
for all to authenticated
using (true)
with check (true);

grant select, insert, update on public.sales_transactions to authenticated;
notify pgrst, 'reload schema';
