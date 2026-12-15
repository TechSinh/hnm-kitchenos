// Kiểm thử migration 20261215050000: thu ngân không ghi thẳng bảng kho siêu thị; hàm security definer vẫn ghi được.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
try {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create table public.user_roles(id uuid primary key, role text not null);
    insert into public.user_roles values ('00000000-0000-0000-0000-000000000001','CASHIER');
    create function public.has_any_role(r text[]) returns boolean language sql stable security definer as $$
      select exists(select 1 from public.user_roles where id = auth.uid() and role = any(r)) $$;
    create table public.hnm_supermarket_items(id int primary key, item_name text);
    create table public.hnm_supermarket_transactions(id int primary key, qty numeric);
    alter table public.hnm_supermarket_items enable row level security;
    alter table public.hnm_supermarket_transactions enable row level security;
    create policy rbac_supermarket_items_read on public.hnm_supermarket_items for select to authenticated using (true);
    create policy rbac_supermarket_tx_read on public.hnm_supermarket_transactions for select to authenticated using (true);
    create policy rbac_supermarket_items_write on public.hnm_supermarket_items for all to authenticated
      using (has_any_role(array['CASHIER'])) with check (has_any_role(array['CASHIER']));
    create policy rbac_supermarket_tx_write on public.hnm_supermarket_transactions for all to authenticated
      using (has_any_role(array['CASHIER'])) with check (has_any_role(array['CASHIER']));
    grant usage on schema auth, public to authenticated, anon;
    grant execute on function auth.uid(), public.has_any_role(text[]) to authenticated, anon;
    grant all on public.hnm_supermarket_items, public.hnm_supermarket_transactions to authenticated;
    create function public.fn_w() returns void language sql security definer as $$
      insert into public.hnm_supermarket_transactions values (1, 5) $$;
    grant execute on function public.fn_w() to authenticated;
  `);
  const as = (role) => db.exec(`reset role; select set_config('test.uid','00000000-0000-0000-0000-000000000001',false); set role ${role};`);
  await as('authenticated');
  await db.exec(`insert into public.hnm_supermarket_transactions values (99, 1)`); // trước migration: ghi thẳng được
  await db.exec(`reset role`);
  await db.exec(await readFile('supabase/migrations/20261215050000_supermarket_tables_no_direct_write.sql', 'utf8'));

  await as('authenticated');
  for (const sql of [
    `insert into public.hnm_supermarket_transactions values (2, 1)`,
    `insert into public.hnm_supermarket_items values (2, 'x')`,
    `update public.hnm_supermarket_transactions set qty = 0`,
    `delete from public.hnm_supermarket_transactions`,
    `truncate public.hnm_supermarket_transactions`,
  ]) await assert.rejects(db.exec(sql), /permission denied|row-level security/, sql);
  assert.equal((await db.query('select count(*)::int n from public.hnm_supermarket_transactions')).rows[0].n, 1); // vẫn đọc được
  await db.exec('select public.fn_w()'); // hàm security definer vẫn ghi
  assert.equal((await db.query('select count(*)::int n from public.hnm_supermarket_transactions')).rows[0].n, 2);
  console.log('OK supermarket-no-direct-write');
} finally { await db.close(); }
