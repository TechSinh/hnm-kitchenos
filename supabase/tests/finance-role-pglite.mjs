import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
try {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('test.uid', true), '')::uuid
    $$;
    create table public.user_roles(id uuid primary key, role text not null,
      constraint user_roles_role_check check(role in ('ADMIN','VIEWER')));
    insert into public.user_roles values
      ('00000000-0000-0000-0000-000000000001','ADMIN'),
      ('00000000-0000-0000-0000-000000000002','VIEWER');
    create function public.get_user_role(id uuid) returns text language sql security definer as $$
      select role from public.user_roles where user_roles.id = $1
    $$;
    create table public.supplier_payables(id int);
    create table public.hnm_canteen_pos_reconciliations(id int);
    create table public.confidential_supplier_contracts(id int);
    create table public.hnm_payrolls(id int);
    create table public.daily_operating_costs(id int);
    alter table public.supplier_payables enable row level security;
    alter table public.hnm_canteen_pos_reconciliations enable row level security;
    alter table public.confidential_supplier_contracts enable row level security;
    alter table public.daily_operating_costs enable row level security;
    grant usage on schema auth to authenticated;
    grant select on public.supplier_payables, public.hnm_canteen_pos_reconciliations, public.confidential_supplier_contracts to authenticated;
    insert into public.supplier_payables values (1);
  `);
  await db.exec(await readFile('supabase/migrations/20261109045000_finance_role.sql', 'utf8'));
  await db.exec(`update public.user_roles set role='FINANCE' where id='00000000-0000-0000-0000-000000000001';
    select set_config('test.uid','00000000-0000-0000-0000-000000000001',false); set role authenticated`);
  assert.equal((await db.query('select count(*)::int as n from public.supplier_payables')).rows[0].n, 1);
  await db.exec('insert into public.hnm_payrolls values (1); insert into public.daily_operating_costs values (1)');
  await db.exec("select set_config('test.uid','00000000-0000-0000-0000-000000000002',false)");
  assert.equal((await db.query('select count(*)::int as n from public.supplier_payables')).rows[0].n, 0);
  await assert.rejects(() => db.exec('insert into public.hnm_payrolls values (2)'), /row-level security/);
  console.log('FINANCE: quyền đọc công nợ và ghi lương/chi phí, từ chối VIEWER đạt.');
} finally {
  await db.close();
}
