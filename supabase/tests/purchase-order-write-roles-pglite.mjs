// Kiểm 20261225130000_purchase_order_write_roles.sql trên PGlite (vai x thao tác, áp 2 lần, undo). CHỈ LOCAL.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const sql = (p) => readFile(new URL(p, import.meta.url), 'utf8');
const db = new PGlite();
const as = (role) => db.exec(`select set_config('test.role','${role}',false)`);
const n = async (q) => (await db.query(`${q} returning 1`)).rows.length;
const ins = (t) => db.query(`insert into public.${t} default values`);
const R = (a) => `public.get_user_role((select auth.uid())) = any(array[${a.map((x) => `'${x}'`)}])`;
const W = ['ADMIN', 'MANAGER', 'KHO', 'WAREHOUSE'];

try {
  // Dựng đúng bộ policy đang có trên production (đọc pg_policies 2026-12-25).
  await db.exec(`
    create role authenticated;
    create schema auth;
    create function auth.role() returns text language sql as $$ select 'authenticated'::text $$;
    create function auth.uid() returns uuid language sql as $$ select '00000000-0000-0000-0000-000000000001'::uuid $$;
    create function public.get_user_role(uuid) returns text language sql stable as $$ select current_setting('test.role', true) $$;
    create table public.hnm_purchase_orders(id serial primary key);
    create table public.hnm_po_items(id serial primary key);
    grant usage on schema auth, public to authenticated;
    grant all on public.hnm_purchase_orders, public.hnm_po_items to authenticated;
    grant usage on all sequences in schema public to authenticated;
    alter table public.hnm_purchase_orders enable row level security;
    alter table public.hnm_po_items enable row level security;
    create policy p_manage_po on public.hnm_purchase_orders for all to authenticated using ((select auth.role()) = 'authenticated');
    create policy deny_delete_po on public.hnm_purchase_orders for delete to authenticated using (false);
    create policy hnm_po_delete_admin on public.hnm_purchase_orders for delete to authenticated using (${R(['ADMIN'])});
    create policy hnm_po_insert_roles on public.hnm_purchase_orders for insert to authenticated with check (${R(W)});
    create policy hnm_po_update_roles on public.hnm_purchase_orders for update to authenticated using (${R(W)}) with check (${R(W)});
    create policy hnm_po_read_roles on public.hnm_purchase_orders for select to authenticated using (${R([...W, 'KETOAN', 'QA', 'FINANCE'])});
    create policy hnm_po_items_read_roles on public.hnm_po_items for select to authenticated using (${R([...W, 'KETOAN', 'QA', 'FINANCE'])});
    create policy hnm_po_items_write_roles on public.hnm_po_items for all to authenticated using (${R(W)}) with check (${R(W)});
    insert into public.hnm_purchase_orders default values;
  `);
  const up = await sql('../migrations/20261225130000_purchase_order_write_roles.sql');
  await db.exec(up);
  await db.exec(up);
  await db.exec('set role authenticated');

  for (const role of [...W, 'FINANCE']) {
    await as(role);
    await ins('hnm_purchase_orders');
    await ins('hnm_po_items');
    assert.ok((await n('update public.hnm_purchase_orders set id = id')) > 0, role);
    if (role !== 'ADMIN') assert.equal(await n('delete from public.hnm_purchase_orders'), 0, role);
  }
  for (const role of ['KETOAN', 'QA', 'BEP', 'COURIER', 'CASHIER', 'VIEWER', '']) {
    await as(role);
    for (const t of ['hnm_purchase_orders', 'hnm_po_items']) await assert.rejects(() => ins(t), /row-level security/, role);
    assert.equal(await n('update public.hnm_purchase_orders set id = id'), 0, role);
    assert.equal(await n('delete from public.hnm_purchase_orders'), 0, role);
  }
  await as('ADMIN');
  assert.ok((await n('delete from public.hnm_purchase_orders')) > 0);

  await db.exec('reset role');
  await db.exec(await sql('../../docs/rollback/20261225130000_purchase_order_write_roles.undo.sql'));
  await db.exec('set role authenticated');
  await as('VIEWER');
  await ins('hnm_purchase_orders');
  console.log('PASS purchase order write roles');
} finally {
  await db.close();
}
