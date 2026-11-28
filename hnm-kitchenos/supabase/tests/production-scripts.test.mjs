import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';

test('seed và dry run trên schema mô phỏng UUID, dữ liệu dry run được rollback', async () => {
  const db = new PGlite();
  const read = (file) => readFile(resolve('supabase', file), 'utf8');
  try {
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth;
      create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz, deleted_at timestamptz, banned_until timestamptz);
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
      $$;
    `);
    const prefix = await read('tests/therapeutic-bom-fefo-staging-prefix.sql');
    await db.exec(prefix.replaceAll('ingredient_id text', 'ingredient_id uuid'));
    await db.exec(`
      alter table public.inventory_batches alter column id set default gen_random_uuid();
      alter table public.inventory_batches add column name text;
      alter table public.inventory_batches add column batch_code text;
      alter table public.inventory_batches add column unit text;
      alter table public.inventory_batches add column cost numeric;
      alter table public.hnm_therapeutic_orders add column patient_pid text;
      alter table public.hnm_therapeutic_orders add column patient_name text;
      alter table public.hnm_therapeutic_orders add column department text;
      alter table public.hnm_therapeutic_orders add column room_bed text;
      create table public.user_roles(id uuid primary key references auth.users(id), role text not null, updated_at timestamptz not null default now());
      create table public.hnm_supplier_price_positions(user_id uuid primary key references auth.users(id), position_code text not null, assigned_at timestamptz default now());
      create or replace function public.get_user_role(uid uuid) returns text language sql stable as $$
        select coalesce((select role from public.user_roles where id=uid), 'VIEWER')
      $$;
      insert into auth.users(id,email,email_confirmed_at) values
        ('68dc02b8-a96a-4cf0-8dac-818cb88a3412','admin@hnm.vn',now()),
        ('ebbdd5a4-2b1e-4319-b7ea-422640758542','giamdoc@hnm.vn',now()),
        ('62702ac4-d1d7-4bb7-bbdc-d8f32c4f5fbe','ketoan@hnm.vn',now()),
        ('636fe75e-bd87-4446-85e0-bef2c08d36db','viewer@hnm.vn',now()),
        ('69d6ba38-93dd-4a9a-a7ff-1ce4527f2429','xsm@hnm.vn',now());
      commit;
    `);
    for (const file of [
      'migrations/20261107140000_therapeutic_order_batch_qa.sql',
      'migrations/20261109006000_batch_qa_hard_gate.sql',
      'migrations/20261109007000_dish_bom_versions.sql',
      'migrations/20261109009000_fefo_export_v2.sql',
      'migrations/20261109010000_therapeutic_bom_fefo.sql',
      'migrations/20261109011000_atomic_ingredient_receipt.sql',
      'migrations/20261109013000_module3_food_safety.sql',
      'migrations/20261109044000_warehouse_catalog.sql',
    ]) await db.exec(await read(file));
    const seed = await read('seed_production_master_data.sql');
    await db.exec(seed);
    await db.exec(seed);
    await db.exec("select set_config('request.jwt.claim.sub','',false)");
    await db.exec(await read('e2e_dry_run_production.sql'));
    assert.equal((await db.query('select auth.uid() as uid')).rows[0].uid, null);
    const result = await db.query(`select
      (select count(*)::int from public.ingredients) as ingredients,
      (select count(*)::int from public.inventory_batches) as batches,
      (select count(*)::int from public.stock_exports) as exports,
      (select count(*)::int from public.hnm_food_safety_logs) as logs,
      (select role from public.user_roles where id='68dc02b8-a96a-4cf0-8dac-818cb88a3412') as admin`);
    assert.deepEqual(result.rows[0], { ingredients: 7, batches: 0, exports: 0, logs: 0, admin: 'ADMIN' });
    const roles = await db.query(`select role from public.user_roles where id in
      ('ebbdd5a4-2b1e-4319-b7ea-422640758542','69d6ba38-93dd-4a9a-a7ff-1ce4527f2429') order by role`);
    assert.deepEqual(roles.rows.map(row => row.role), ['ADMIN', 'WAREHOUSE']);
    const position = await db.query(`select position_code from public.hnm_supplier_price_positions
      where user_id='62702ac4-d1d7-4bb7-bbdc-d8f32c4f5fbe'`);
    assert.equal(position.rows[0].position_code, 'KE_TOAN_DU_AN');
    const finance = await db.query(`select role from public.user_roles
      where id='62702ac4-d1d7-4bb7-bbdc-d8f32c4f5fbe'`);
    assert.equal(finance.rows[0].role, 'FINANCE');
    await db.exec("update public.user_roles set role='VIEWER' where id='68dc02b8-a96a-4cf0-8dac-818cb88a3412'");
    const dryRun = await read('e2e_dry_run_production.sql');
    await assert.rejects(() => db.exec(dryRun), /ADMIN dry run không tồn tại/);
    await db.exec('rollback');
  } finally {
    await db.close();
  }
});
