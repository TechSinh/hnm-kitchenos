// Kiểm thử migration 20261213100000_inventory_guards_and_ledger_report trên PGlite.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
try {
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    create function auth.uid() returns uuid language sql as $$ select '00000000-0000-0000-0000-0000000000aa'::uuid $$;
    -- Giả lập has_any_role: vai trò hiện tại lấy từ cấu hình test.role.
    create function public.has_any_role(r text[]) returns boolean language sql as $$
      select current_setting('test.role', true) = any(r) $$;

    create table public.ingredients (ingredient_id text primary key, stock_quantity numeric(14,3) not null default 0);
    create table public.inventory_batches (id uuid primary key default gen_random_uuid(), ingredient_id text not null, qty numeric(14,3) not null default 0);
    create table public.hnm_ingredients (ingredient_id varchar(50) primary key, stock_quantity numeric(10,2) default 0);
    create table public.hnm_inventory_batches (id uuid primary key default gen_random_uuid(), ingredient_id varchar(50), qty numeric(10,2) default 0);

    create function public.fn_start_production(p_batch_id uuid, p_items jsonb) returns uuid language sql as $$ select p_batch_id $$;
    grant execute on function public.fn_start_production(uuid, jsonb) to authenticated;
    create function public.fn_process_export_fefo_v2(uuid, text, date, text, text, jsonb, text[]) returns jsonb language sql as $$ select '{}'::jsonb $$;
  `);

  const sql = await readFile('supabase/migrations/20261213100000_inventory_guards_and_ledger_report.sql', 'utf8');
  await db.exec(sql);
  await db.exec(sql); // chạy lặp không lỗi

  // 1. fn_start_production bị thu hồi
  const priv = (await db.query(`select
    has_function_privilege('anon','public.fn_start_production(uuid,jsonb)','execute') a,
    has_function_privilege('authenticated','public.fn_start_production(uuid,jsonb)','execute') u`)).rows[0];
  assert.deepEqual(priv, { a: false, u: false });

  // 2. search_path của FEFO v2
  const cfg = (await db.query(`select proconfig from pg_proc where proname = 'fn_process_export_fefo_v2'`)).rows[0].proconfig;
  assert.ok(cfg.some(c => c.startsWith('search_path=')), 'fn_process_export_fefo_v2 phải có search_path');

  // 3. CHECK không âm
  await assert.rejects(() => db.query(`insert into public.ingredients values ('X', -1)`), /ck_ingredients_stock_nonneg/);
  await assert.rejects(() => db.query(`insert into public.inventory_batches (ingredient_id, qty) values ('X', -0.5)`), /ck_inventory_batches_qty_nonneg/);
  await db.exec(`insert into public.ingredients values ('A', 5), ('B', 2)`);
  await assert.rejects(() => db.query(`update public.ingredients set stock_quantity = stock_quantity - 10 where ingredient_id = 'B'`), /ck_ingredients_stock_nonneg/);

  // 4. Báo cáo đối soát: seed lệch ở cả hai bộ bảng
  await db.exec(`
    insert into public.inventory_batches (ingredient_id, qty) values ('A', 3), ('B', 2);       -- A lệch (5 vs 3), B khớp
    insert into public.hnm_ingredients values ('H1', 4), ('H2', 1);
    insert into public.hnm_inventory_batches (ingredient_id, qty) values ('H1', 4), ('H2', 0.5); -- H2 lệch
  `);

  await db.exec(`select set_config('test.role', 'VIEWER', false)`);
  await assert.rejects(() => db.query('select public.fn_inventory_ledger_report()'), /Không có quyền/);

  await db.exec(`select set_config('test.role', 'KHO', false)`);
  const report = (await db.query('select public.fn_inventory_ledger_report() r')).rows[0].r;
  assert.equal(report.live.drift_rows, 1);
  assert.equal(report.live.drift_sample[0].ingredient_id, 'A');
  assert.equal(Number(report.live.stock_sum), 7);
  assert.equal(Number(report.live.batch_sum), 5);
  assert.equal(report.legacy_hnm.drift_rows, 1);
  assert.equal(report.legacy_hnm.drift_sample[0].ingredient_id, 'H2');
  assert.equal(report.legacy_hnm.ingredients, 2);

  // anon không gọi được báo cáo
  assert.equal((await db.query(`select has_function_privilege('anon','public.fn_inventory_ledger_report()','execute') a`)).rows[0].a, false);

  console.log('Inventory guards (PGlite): thu hồi quyền, search_path, CHECK không âm, báo cáo lệch hai sổ, chạy lặp đạt.');
} finally {
  await db.close();
}
