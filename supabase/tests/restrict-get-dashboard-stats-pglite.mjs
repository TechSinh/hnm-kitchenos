import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const uid = (n) => `00000000-0000-0000-0000-00000000000${n}`;
const db = new PGlite();
try {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create table public.user_roles(id uuid primary key, role text not null);
    insert into public.user_roles values ('${uid(1)}','ADMIN'),('${uid(2)}','FINANCE'),('${uid(3)}','CASHIER'),('${uid(4)}','WAREHOUSE');
    create function public.get_user_role(id uuid) returns text language sql security definer as $$ select role from public.user_roles where user_roles.id = $1 $$;
    create function public.has_any_role(allowed_roles text[]) returns boolean language sql stable security definer set search_path to 'public'
      as $$ select auth.uid() is not null and public.get_user_role(auth.uid()) = any(allowed_roles) $$;
    create table public.sales_transactions(total_gross_amount numeric, status text, created_at timestamptz default now());
    create table public.hnm_therapeutic_orders(id serial, total_price numeric, status text, order_date date);
    create table public.hnm_hospital_invoices(total_amount numeric, invoice_date date, status text);
    create table public.stock_exports(total_value numeric, export_date date);
    insert into public.sales_transactions values (100,'COMPLETED', now());
    create function public.get_dashboard_stats(p_start_date date, p_end_date date) returns jsonb language sql security definer as $$ select '{"old":1}'::jsonb $$;
    grant usage on schema auth, public to authenticated;
    grant execute on all functions in schema public to authenticated;
  `);
  await db.exec(await readFile('supabase/migrations/20261216060000_restrict_get_dashboard_stats.sql', 'utf8'));
  await db.exec('set role authenticated');
  const call = () => db.query("select public.get_dashboard_stats(current_date - 1, current_date + 1) r");
  for (const n of [1, 2]) {
    await db.exec(`select set_config('test.uid','${uid(n)}',false)`);
    assert.equal((await call()).rows[0].r.revenueToday, 100); // ADMIN/FINANCE vẫn ra số
  }
  for (const n of ['3', '4', '']) {
    await db.exec(`select set_config('test.uid','${n ? uid(n) : ''}',false)`);
    await assert.rejects(call, /Không có quyền/);
  }
  console.log('get_dashboard_stats: ADMIN/FINANCE đọc được, thu ngân/kho/chưa đăng nhập bị chặn.');
} finally {
  await db.close();
}
