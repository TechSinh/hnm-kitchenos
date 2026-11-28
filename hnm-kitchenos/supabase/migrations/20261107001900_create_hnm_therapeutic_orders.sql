create table if not exists public.hnm_therapeutic_orders (
  id uuid primary key default gen_random_uuid(),
  order_date date,
  meal_session text,
  diet_code text,
  status text,
  total_price numeric,
  production_batch_id uuid,
  patient_pid text,
  patient_name text,
  department text,
  room_bed text,
  created_at timestamptz default now(),
  doctor text,
  diagnosis text,
  formula text,
  details text,
  hospital_diet_code text,
  quantity integer default 1,
  date_of_birth date,
  ticket_number text,
  unit_price numeric default 0,
  nutrition_info text,
  printed_at timestamptz default now(),
  notes text
);

-- Bật RLS (Các file migration sau sẽ thêm policy chi tiết)
alter table public.hnm_therapeutic_orders enable row level security;