import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('FINANCE ghi ảnh chụp đối soát POS qua RPC và không vượt rào chắn', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth;
      create table auth.users(id uuid primary key);
      insert into auth.users values ('00000000-0000-0000-0000-000000000001');
      create function auth.uid() returns uuid language sql as $$ select '00000000-0000-0000-0000-000000000001'::uuid $$;
      create function public.get_user_role(uuid) returns text language sql as $$ select current_setting('test.role', true) $$;
      create table public.sales_transactions(status text, floor smallint, created_at timestamptz, total_gross_amount numeric);
      create table public.hnm_pos_devices(id uuid primary key, floor smallint, registered_at timestamptz);
      create table public.hnm_pos_device_sync_status(shift_date date, device_id uuid, synced boolean);
      insert into public.sales_transactions values ('COMPLETED',2,'2026-01-05 11:30:00+07',12000);
      grant usage on schema auth to authenticated;
    `);
    await db.exec(await readFile('supabase/migrations/20261109026000_canteen_pos_reconciliation.sql', 'utf8'));
    await db.exec(`create function public.fn_pos_sync_status(date,smallint) returns jsonb language sql as $$ select '{}'::jsonb $$`);
    const upgrade = await readFile('supabase/migrations/20261109049000_finance_warehouse_forward.sql', 'utf8');
    await db.exec(upgrade);
    await db.exec(upgrade);
    await db.exec("select set_config('test.role','FINANCE',false); set role authenticated");
    const sql = "select (public.fn_record_canteen_reconciliation('86000000-0000-0000-0000-000000000001','2026-01-05',2::smallint,100,10100,2000)).variance_amount as variance";
    assert.equal(Number((await db.query(sql)).rows[0].variance), 0);
    await db.query(sql);
    await assert.rejects(() => db.query(sql.replace('10100', '10101')), /chống trùng/);
    assert.equal((await db.query("select public.fn_pos_sync_status('2026-01-05',2::smallint) as status")).rows[0].status.close_available, false);
    await assert.rejects(() => db.exec("insert into public.hnm_canteen_pos_reconciliations default values"), /permission denied/);
    await db.exec("select set_config('test.role','VIEWER',false)");
    await assert.rejects(() => db.query(sql), /không có quyền/i);
    await db.exec('reset role');
    assert.equal((await db.query('select count(*)::int as n from public.hnm_canteen_pos_reconciliations')).rows[0].n, 1);
  } finally {
    await db.close();
  }
});
