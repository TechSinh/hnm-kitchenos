import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('migration mới cấp đọc FINANCE có điều kiện và không mở ghi sổ công nợ', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth;
      create function auth.uid() returns uuid language sql stable as $$ select '00000000-0000-0000-0000-000000000001'::uuid $$;
      create function public.get_user_role(uuid) returns text language sql stable as $$ select current_setting('test.role', true) $$;
      grant usage on schema auth to authenticated;
      create table public.supplier_payables(id int primary key);
      alter table public.supplier_payables enable row level security;
      insert into public.supplier_payables values (1);
      create table public.hnm_payrolls(id int primary key);
      alter table public.hnm_payrolls enable row level security;
    `);
    const migration = await readFile('supabase/migrations/20261109049000_finance_warehouse_forward.sql', 'utf8');
    await db.exec(migration);
    await db.exec(migration);
    await db.exec("select set_config('test.role','FINANCE',false); set role authenticated");
    assert.equal((await db.query('select count(*)::int as n from public.supplier_payables')).rows[0].n, 1);
    await assert.rejects(() => db.exec('insert into public.supplier_payables values (2)'), /permission denied/);
    await db.exec('insert into public.hnm_payrolls values (1)');
    await db.exec("select set_config('test.role','VIEWER',false)");
    assert.equal((await db.query('select count(*)::int as n from public.supplier_payables')).rows[0].n, 0);
    await assert.rejects(() => db.exec('insert into public.hnm_payrolls values (2)'), /row-level security/);
  } finally {
    await db.close();
  }
});
