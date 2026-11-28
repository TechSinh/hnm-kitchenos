import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const exec = sql => db.exec(sql);
const scalar = async sql => (await db.query(sql)).rows[0];
const rejects = async (sql, pattern) => {
  await assert.rejects(exec(sql), error => { assert.match(error.message, pattern); return true; });
};

try {
  await exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('test.user',true),'')::uuid $$;
    create function public.get_user_role(uuid) returns text language sql as $$ select coalesce(nullif(current_setting('test.role',true),''),'ADMIN') $$;
    insert into auth.users values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
    create table public.suppliers(supplier_id text primary key);
    insert into public.suppliers values ('s1');
    create table public.supplier_prices(id integer primary key, price numeric);
    create table public.supplier_price_history(id integer primary key, price numeric);
    create table public.confidential_supplier_contracts(
      contract_id uuid primary key default gen_random_uuid(), supplier_id text, ingredient_id uuid,
      contract_unit_price numeric, effective_from date, effective_to date, is_active boolean, idempotency_key text unique);
    create table public.hnm_pos_devices(id uuid primary key, floor smallint, registered_at timestamptz);
    insert into public.hnm_pos_devices values
      ('10000000-0000-0000-0000-000000000001',2,'2026-01-01'),
      ('10000000-0000-0000-0000-000000000002',2,'2026-01-01'),
      ('10000000-0000-0000-0000-000000000003',4,'2026-01-01');
    alter table public.supplier_prices enable row level security;
    alter table public.supplier_price_history enable row level security;
    alter table public.confidential_supplier_contracts enable row level security;
    create policy admin_write on public.supplier_prices for all to authenticated using (true) with check (true);
    create policy admin_write on public.supplier_price_history for all to authenticated using (true) with check (true);
    grant select on public.supplier_prices, public.supplier_price_history to authenticated;
    select set_config('test.user','00000000-0000-0000-0000-000000000001',false);
  `);
  await exec(await readFile(resolve('supabase', 'migrations', '20261109038000_supplier_price_and_pos_sync_guards.sql'), 'utf8'));
  await exec('set role authenticated');
  assert.equal((await scalar('select public.fn_can_manage_supplier_prices() as allowed')).allowed, false);
  await rejects('insert into public.supplier_prices values (1,10)', /row-level security|TQL_DU_AN/);
  await rejects(`select public.fn_create_supplier_contract('s1','i1',10,'2026-01-01',null,'k1')`, /TQL_DU_AN/);
  await rejects(`insert into public.hnm_supplier_price_positions values ('00000000-0000-0000-0000-000000000001','TQL_DU_AN')`, /permission denied/);
  const status = (await scalar(`select public.fn_pos_sync_status('2026-01-02',2::smallint) as status`)).status;
  assert.deepEqual(status, { devices: 2, synced: 0, close_available: false });
  assert.deepEqual((await scalar(`select public.fn_pos_sync_status('2025-01-01',2::smallint) as status`)).status,
    { devices: 0, synced: 0, close_available: false });
  assert.deepEqual((await scalar(`select public.fn_pos_sync_status('2026-01-02',4::smallint) as status`)).status,
    { devices: 1, synced: 0, close_available: false });
  await rejects(`select public.fn_pos_sync_status('2026-01-02',3::smallint)`, /không hợp lệ/);
  await exec(`select set_config('test.role','VIEWER',false)`);
  await rejects(`select public.fn_pos_sync_status('2026-01-02',2::smallint)`, /không có quyền/i);
  await exec(`select set_config('test.role','ADMIN',false)`);
  await rejects(`insert into public.hnm_pos_device_sync_status values ('2026-01-02','10000000-0000-0000-0000-000000000001',true)`, /permission denied/);
  await exec('reset role');
  await exec(`insert into public.hnm_supplier_price_positions(user_id,position_code) values ('00000000-0000-0000-0000-000000000002','KE_TOAN_DU_AN');
    select set_config('test.user','00000000-0000-0000-0000-000000000002',false);`);
  await exec('set role authenticated');
  assert.equal((await scalar('select public.fn_can_manage_supplier_prices() as allowed')).allowed, true);
  await exec('insert into public.supplier_prices values (1,10); update public.supplier_prices set price=20 where id=1;');
  assert.equal(Number((await scalar('select price from public.supplier_prices where id=1')).price), 20);
  await exec('delete from public.supplier_prices where id=1');
  await rejects(`select public.fn_create_supplier_contract('s1','i1',10,'2026-01-01',null,'k1')`, /UUID/);
  await exec(`select public.fn_create_supplier_contract('s1','10000000-0000-0000-0000-000000000001',10,'2026-01-01',null,'k1');
    select public.fn_create_supplier_contract('s1','10000000-0000-0000-0000-000000000001',10,'2026-01-01',null,'k1')`);
  await rejects(`select public.fn_create_supplier_contract('s1','10000000-0000-0000-0000-000000000001',11,'2026-01-01',null,'k1')`, /idempotency/);
  await exec('reset role');
  await rejects(`insert into public.hnm_pos_device_sync_status values ('2026-01-02','10000000-0000-0000-0000-000000000001',true)`, /check constraint/);
  console.log('Đơn giá: phân quyền chức danh database; POS: chưa cho xác nhận đồng bộ giả.');
} finally {
  await db.close();
}
