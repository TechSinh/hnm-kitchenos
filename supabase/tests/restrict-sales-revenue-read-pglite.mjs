import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const U = { admin: '1', fin: '2', cashier: '3', other: '4', kho: '5', anon: '' };
const uid = (n) => (n ? `00000000-0000-0000-0000-00000000000${n}` : '');
const db = new PGlite();
const as = async (who) => db.exec(`select set_config('test.uid','${uid(U[who])}',false)`);
try {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create function auth.role() returns text language sql stable as $$ select case when auth.uid() is null then 'anon' else 'authenticated' end $$;
    create table public.user_roles(id uuid primary key, role text not null);
    insert into public.user_roles values ('${uid(1)}','ADMIN'),('${uid(2)}','FINANCE'),('${uid(3)}','CASHIER'),('${uid(4)}','CASHIER'),('${uid(5)}','WAREHOUSE');
    create function public.get_user_role(id uuid) returns text language sql security definer as $$ select role from public.user_roles where user_roles.id = $1 $$;
    create function public.has_any_role(allowed_roles text[]) returns boolean language sql stable security definer set search_path to 'public'
      as $$ select auth.uid() is not null and public.get_user_role(auth.uid()) = any(allowed_roles) $$;
    create table public.sales_transactions(id serial primary key, total_gross_amount numeric, status text default 'COMPLETED',
      created_by uuid, cashier_id uuid, created_at timestamptz default now());
    alter table public.sales_transactions enable row level security;
    create policy p_read_sales_transactions on public.sales_transactions for select to authenticated using ((select auth.role()) = 'authenticated');
    create policy p_write_sales_transactions on public.sales_transactions for all to authenticated using ((select auth.role()) = 'authenticated');
    create policy sales_transactions_authenticated_read on public.sales_transactions for select to authenticated using (true);
    create policy rbac_sales_transactions_write on public.sales_transactions for all to authenticated using (public.has_any_role(ARRAY['ADMIN'::text, 'QUẢN TRỊ VIÊN'::text, 'MANAGER'::text, 'CHUTICH'::text, 'CASHIER'::text, 'THUNGAN'::text, 'FINANCE'::text, 'KETOAN'::text, 'ACCOUNTANT'::text]));
    insert into public.sales_transactions(total_gross_amount, created_by) values (100,'${uid(3)}'),(200,'${uid(4)}');
    create function public.get_dashboard_stats_v2(p_range text default 'today') returns json language sql as $$ select '{}'::json $$;
    create function public.get_hospital_receivables() returns jsonb language sql as $$ select '{}'::jsonb $$;
    grant usage on schema auth, public to authenticated;
    grant select, insert, update, delete on public.sales_transactions to authenticated; grant select on public.user_roles to authenticated; grant usage on all sequences in schema public to authenticated;
    grant execute on all functions in schema public to authenticated;
  `);
  await db.exec(await readFile('supabase/migrations/20261216050000_restrict_sales_revenue_read.sql', 'utf8'));
  await db.exec('set role authenticated');
  const n = async (who) => { await as(who); return (await db.query('select count(*)::int n from public.sales_transactions')).rows[0].n; };
  assert.equal(await n('admin'), 2);
  assert.equal(await n('fin'), 2);
  assert.equal(await n('cashier'), 1); // chỉ giao dịch của mình
  assert.equal(await n('kho'), 0);
  await as('cashier'); // thu ngân vẫn ghi được (qua policy INSERT mới)
  await db.query(`insert into public.sales_transactions(total_gross_amount, created_by) values (50, '${uid(3)}')`);
  assert.equal(await n('cashier'), 2);
  await as('kho');
  await assert.rejects(() => db.query("insert into public.sales_transactions(total_gross_amount) values (1)"), /row-level security/);
  for (const who of ['admin', 'fin']) { await as(who); await db.query('select public.get_dashboard_stats_v2()'); await db.query('select public.get_hospital_receivables()'); }
  for (const who of ['cashier', 'kho', 'anon']) {
    await as(who);
    await assert.rejects(() => db.query('select public.get_dashboard_stats_v2()'), /Không có quyền/);
    await assert.rejects(() => db.query('select public.get_hospital_receivables()'), /Không có quyền/);
  }
  console.log('Chặn lộ doanh thu: admin/tài chính đọc đủ, thu ngân chỉ của mình, kho và chưa đăng nhập bị chặn.');
} finally {
  await db.close();
}
