import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('nâng cấp UUID giữ khóa ngoại, từ chối dữ liệu cũ và cấp quyền lương FINANCE', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth;
      create function auth.uid() returns uuid language sql stable as $$
        select '00000000-0000-0000-0000-000000000001'::uuid
      $$;
      create function public.get_user_role(uuid) returns text language sql stable as $$
        select current_setting('test.role', true)
      $$;
      grant usage on schema auth to authenticated;
      create table public.ingredients(ingredient_id text primary key);
      create table public.inventory_batches(id int primary key, ingredient_id text references public.ingredients(ingredient_id));
      create table public.confidential_supplier_contracts(id int primary key, ingredient_id text references public.ingredients(ingredient_id));
      create table public.hnm_payrolls(id int primary key, amount numeric);
      create table public.daily_operating_costs(id int primary key, amount numeric);
      create table public.supplier_payments(id int primary key);
      alter table public.supplier_payments enable row level security;
      insert into public.supplier_payments values (1);
      insert into public.ingredients values ('RICE-01');
      insert into public.inventory_batches values (1,'RICE-01');
      insert into public.confidential_supplier_contracts values (1,'RICE-01');
    `);
    const migration = await readFile('supabase/migrations/20261109048000_finance_uuid_forward.sql', 'utf8');
    await assert.rejects(() => db.exec(migration), /không phải UUID/);
    assert.equal((await db.query('select ingredient_id from public.inventory_batches')).rows[0].ingredient_id, 'RICE-01');
    await db.exec(`
      delete from public.inventory_batches; delete from public.confidential_supplier_contracts; delete from public.ingredients;
      insert into public.ingredients values ('10000000-0000-0000-0000-000000000001');
      insert into public.inventory_batches values (1,'10000000-0000-0000-0000-000000000001');
      insert into public.confidential_supplier_contracts values (1,'10000000-0000-0000-0000-000000000001');
      create table public.other_reference(id text references public.ingredients(ingredient_id));
    `);
    await assert.rejects(() => db.exec(migration), /khóa ngoại nguyên liệu khác/);
    assert.equal((await db.query("select udt_name from information_schema.columns where table_name='ingredients' and column_name='ingredient_id'")).rows[0].udt_name, 'text');
    await db.exec('drop table public.other_reference');
    await db.exec(migration);
    await db.exec(migration);
    const types = await db.query(`select table_name, udt_name from information_schema.columns
      where table_schema='public' and column_name='ingredient_id'
      and table_name in ('ingredients','inventory_batches','confidential_supplier_contracts') order by table_name`);
    assert.deepEqual(types.rows.map(row => row.udt_name), ['uuid', 'uuid', 'uuid']);
    await assert.rejects(() => db.exec("insert into public.inventory_batches values (2,'10000000-0000-0000-0000-000000000002')"), /foreign key/);
    await assert.rejects(() => db.exec("insert into public.confidential_supplier_contracts values (2,'10000000-0000-0000-0000-000000000002')"), /foreign key/);
    await db.exec("select set_config('test.role','FINANCE',false); set role authenticated");
    assert.equal((await db.query('select count(*)::int as n from public.supplier_payments')).rows[0].n, 1);
    await assert.rejects(() => db.exec('insert into public.supplier_payments values (2)'), /permission denied/);
    await db.exec('insert into public.hnm_payrolls values (1,100); update public.hnm_payrolls set amount=200 where id=1; insert into public.daily_operating_costs values (1,50)');
    assert.equal(Number((await db.query('select amount from public.hnm_payrolls where id=1')).rows[0].amount), 200);
    await db.exec("select set_config('test.role','VIEWER',false)");
    assert.equal((await db.query('select count(*)::int as n from public.supplier_payments')).rows[0].n, 0);
    await assert.rejects(() => db.exec('insert into public.hnm_payrolls values (2,1)'), /row-level security/);
    assert.equal((await db.query('select count(*)::int as n from public.hnm_payrolls')).rows[0].n, 0);
  } finally {
    await db.close();
  }
});
