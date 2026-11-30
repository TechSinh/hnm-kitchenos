-- CHỈ DÙNG CHO KIỂM THỬ PGLITE LOCAL. Không áp dụng lên Supabase.
-- Đây là cấu trúc tối thiểu để thử chuỗi migration, không phải schema gốc.
create table public.suppliers (
  supplier_id text primary key,
  supplier_name text,
  status text
);
create table public.purchase_orders (
  po_id uuid primary key default gen_random_uuid(),
  po_code text, supplier_id text, order_date date, notes text,
  total_amount numeric, status text, created_at timestamptz default now()
);
create table public.purchase_order_details (
  id uuid primary key default gen_random_uuid(),
  po_id uuid references public.purchase_orders(po_id),
  ingredient_id text, quantity numeric, unit text, unit_price numeric, total_price numeric
);
create table if not exists public.hnm_therapeutic_orders (
  id uuid primary key default gen_random_uuid(),
  order_date date, meal_session text, diet_code text, status text, total_price numeric
);
create table if not exists public.system_settings (
  id integer primary key, facility_name text, address text, phone text, tax_code text,
  enable_expiry_warning boolean, auto_close_shift boolean
);
create table if not exists public.hnm_production_plans (
  plan_date date not null,
  plan_type text not null,
  item_id text not null,
  planned_quantity numeric not null default 0,
  unit_cost numeric not null default 0,
  attachments jsonb not null default '[]'::jsonb,
  updated_by uuid,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.hnm_staff_profiles (id uuid primary key, job_title text, status text);
create table public.staff (id uuid primary key default gen_random_uuid(), staff_code text unique, full_name text);
create table public.hnm_attendance (staff_id uuid, work_date date, status text);
create table public.hnm_payrolls (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid, month_year text, total_salary numeric, status text, created_at timestamptz default now()
);
create table public.hnm_salary_scales (
  id uuid primary key, job_title text, base_salary numeric, allowance numeric,
  insurance_rate numeric, updated_at timestamptz, created_at timestamptz
);
alter table public.shifts add column staff_id uuid;
alter table public.inventory_batches
  add column name text,
  add column warehouse text,
  add column unit text,
  add column cost numeric;

create table public.audit_logs_default (id uuid primary key);
create table public.accounting_locks (id uuid primary key);
create table public.accounting_periods (id uuid primary key);
create table public.branches (id uuid primary key);
create table public.daily_operating_costs (id uuid primary key);
create table public.document_lines (id uuid primary key);
create table public.document_sequences (id uuid primary key);
create table public.documents (id uuid primary key);
create table public.outbox_events (id uuid primary key);
create table public.users (id uuid primary key);
create table public.supplier_prices (
  id uuid primary key, supplier_id text, ingredient_key text, price numeric, effective_date date
);
create table public.supplier_price_history (id uuid primary key);
create table public.hnm_pos_orders (id uuid primary key);
