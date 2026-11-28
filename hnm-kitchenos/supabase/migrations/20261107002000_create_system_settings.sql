create table if not exists public.system_settings (
  id integer primary key,
  facility_name text,
  address text,
  phone text,
  tax_code text,
  enable_expiry_warning boolean,
  auto_close_shift boolean
);