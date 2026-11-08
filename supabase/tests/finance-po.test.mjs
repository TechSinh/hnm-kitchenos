import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('FINANCE phát hành PO qua Master 02, giữ validation và chống trùng', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth;
      create function auth.uid() returns uuid language sql stable as $$ select '00000000-0000-0000-0000-000000000001'::uuid $$;
      create function public.get_user_role(uuid) returns text language sql stable as $$ select current_setting('test.role', true) $$;
      grant usage on schema auth to authenticated;
      create table public.suppliers(supplier_id text primary key, status text);
      create table public.ingredients(ingredient_id uuid primary key, unit text);
      create table public.inventory_batches(id uuid primary key, ingredient_id uuid references public.ingredients);
      create table public.purchase_orders(po_id uuid primary key default gen_random_uuid(), po_code text, supplier_id text, order_date date, notes text, total_amount numeric, status text);
      create table public.purchase_order_details(id uuid primary key default gen_random_uuid(), po_id uuid references public.purchase_orders, ingredient_id uuid, quantity numeric, unit text, unit_price numeric, total_price numeric);
      create table public.hnm_payrolls(id int);
      create table public.daily_operating_costs(id int);
      insert into public.suppliers values ('s1','ACTIVE');
      insert into public.ingredients values ('10000000-0000-0000-0000-000000000001','kg');
    `);
    await db.exec(await readFile('supabase/migrations/20261109014000_master02_purchase_order.sql', 'utf8'));
    const migration = await readFile('supabase/migrations/20261109049000_finance_warehouse_forward.sql', 'utf8');
    await db.exec(migration);
    await db.exec(migration);
    const request = { po_code: 'PO-01', supplier_id: 's1', order_date: '2026-01-01', items: [{ ingredient_id: '10000000-0000-0000-0000-000000000001', cleanNormPerServing: '0.2', estimatedServings: '100', recoveryRate: '0.8', approvedBufferRate: '0.1', packageSize: '5', unit_price: '100' }] };
    const call = (key, data) => db.query('select public.fn_create_master02_po($1,$2::jsonb) as id', [key, JSON.stringify(data)]);
    const key = '20000000-0000-0000-0000-000000000001';
    await db.exec("select set_config('test.role','FINANCE',false); set role authenticated");
    const id = (await call(key, request)).rows[0].id;
    assert.equal((await call(key, request)).rows[0].id, id);
    await assert.rejects(() => call(key, { ...request, po_code: 'OTHER' }), /chống trùng/);
    await assert.rejects(() => call('20000000-0000-0000-0000-000000000002', { ...request, items: [{ ...request.items[0], recoveryRate: '' }] }), /MISSING_CORE_PO_DATA/);
    await db.exec("select set_config('test.role','VIEWER',false)");
    await assert.rejects(() => call('20000000-0000-0000-0000-000000000003', request), /Chỉ ADMIN hoặc FINANCE/);
    await db.exec('reset role');
    const result = await db.query('select status, total_amount from public.purchase_orders');
    assert.equal(result.rows.length, 1);
    assert.equal(result.rows[0].status, 'SENT');
    assert.equal(Number(result.rows[0].total_amount), 3000);
  } finally {
    await db.close();
  }
});
