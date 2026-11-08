-- FEFO hiện dùng tên kho trong inventory_batches.warehouse; không đổi tên dữ liệu tồn.
create table public.warehouse_catalog (
  code text primary key,
  warehouse_name text not null unique check (btrim(warehouse_name) <> '')
);
insert into public.warehouse_catalog(code, warehouse_name) values
  ('HAM_B1', 'Hầm B1'),
  ('KHO_SOP', 'Kho SOP'),
  ('KHO_CHIA', 'Kho chia suất');
alter table public.warehouse_catalog enable row level security;
revoke all on public.warehouse_catalog from public, anon, authenticated;
grant select on public.warehouse_catalog to authenticated;
create policy warehouse_catalog_read on public.warehouse_catalog for select to authenticated using (true);
notify pgrst, 'reload schema';
