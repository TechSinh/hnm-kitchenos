// Kiểm thử migration 20261215060000: siết UPDATE khảo sát/mẫu suất ăn và INSERT chi trả công nợ theo vai trò.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const U = {
  admin: '00000000-0000-0000-0000-000000000001', qa: '00000000-0000-0000-0000-000000000002',
  bep: '00000000-0000-0000-0000-000000000003', finance: '00000000-0000-0000-0000-000000000004',
  cashier: '00000000-0000-0000-0000-000000000005' };
const db = new PGlite();
const as = (uid, role = 'authenticated') =>
  db.exec(`reset role; select set_config('test.uid','${uid ?? ''}',false); set role ${role};`);
const denied = (sql, msg) => assert.rejects(db.exec(sql), /row-level security|permission denied/, msg);

try {
  await db.exec(`
    create role anon; create role authenticated; create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create table public.user_roles(id uuid primary key, role text not null);
    insert into public.user_roles values ('${U.admin}','ADMIN'),('${U.qa}','QA'),('${U.bep}','BEP'),('${U.finance}','FINANCE'),('${U.cashier}','CASHIER');
    create function public.has_any_role(r text[]) returns boolean language sql stable security definer as $$
      select exists(select 1 from public.user_roles where id = auth.uid() and role = any(r)) $$;
    create table public.hnm_surveys(id int primary key, note text);
    create table public.hnm_meal_samples(id int primary key, note text);
    create table public.supplier_debt_payments(id int primary key, amount numeric);
    alter table public.hnm_surveys enable row level security;
    alter table public.hnm_meal_samples enable row level security;
    alter table public.supplier_debt_payments enable row level security;
    create policy r1 on public.hnm_surveys for select to authenticated using (true);
    create policy r2 on public.hnm_meal_samples for select to authenticated using (true);
    create policy r3 on public.supplier_debt_payments for select to authenticated using (true);
    create policy "Allow public insert survey" on public.hnm_surveys for insert to anon, authenticated with check (true);
    create policy "Allow insert hnm_meal_samples" on public.hnm_meal_samples for insert to authenticated with check (true);
    create policy "Allow auth update survey" on public.hnm_surveys for update to authenticated using (true) with check (true);
    create policy "Allow update hnm_meal_samples" on public.hnm_meal_samples for update to authenticated using (true) with check (true);
    create policy "Allow insert for auth" on public.supplier_debt_payments for insert to authenticated with check (true);
    grant usage on schema auth, public to authenticated, anon;
    grant execute on function auth.uid(), public.has_any_role(text[]) to authenticated, anon;
    grant all on all tables in schema public to authenticated;
    grant insert on public.hnm_surveys to anon;
    insert into public.hnm_surveys values (1,'a'); insert into public.hnm_meal_samples values (1,'a');
  `);
  await db.exec(await readFile('supabase/migrations/20261215060000_tighten_survey_mealsample_debtpay_write.sql', 'utf8'));

  // Thu ngân: bị chặn cả 3 (UPDATE bị RLS lọc 0 dòng, không báo lỗi → kiểm bằng số dòng)
  await as(U.cashier);
  assert.equal((await db.query(`update public.hnm_surveys set note='x' returning id`)).rows.length, 0);
  assert.equal((await db.query(`update public.hnm_meal_samples set note='x' returning id`)).rows.length, 0);
  await denied(`insert into public.supplier_debt_payments values (1, 10)`, 'cashier ghi công nợ');
  // Vai trò được duyệt
  await as(U.qa);
  assert.equal((await db.query(`update public.hnm_surveys set note='q' returning id`)).rows.length, 1);
  assert.equal((await db.query(`update public.hnm_meal_samples set note='q' returning id`)).rows.length, 1);
  await as(U.bep);
  assert.equal((await db.query(`update public.hnm_meal_samples set note='b' returning id`)).rows.length, 1);
  assert.equal((await db.query(`update public.hnm_surveys set note='b' returning id`)).rows.length, 0); // BEP không sửa khảo sát
  await as(U.finance);
  await db.exec(`insert into public.supplier_debt_payments values (1, 10)`);
  assert.equal((await db.query(`update public.hnm_meal_samples set note='f' returning id`)).rows.length, 0);
  // Giữ nguyên: anon INSERT khảo sát, authenticated INSERT mẫu suất ăn
  await as(null, 'anon');
  await db.exec(`insert into public.hnm_surveys values (2,'anon')`);
  await as(U.cashier);
  await db.exec(`insert into public.hnm_meal_samples values (2,'c')`);
  // Chạy lại migration: idempotent
  await db.exec('reset role');
  await db.exec(await readFile('supabase/migrations/20261215060000_tighten_survey_mealsample_debtpay_write.sql', 'utf8'));
  console.log('OK tighten-survey-mealsample-debtpay');
} finally { await db.close(); }
