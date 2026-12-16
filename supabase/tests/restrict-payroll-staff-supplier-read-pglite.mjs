import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const uid = (n) => `00000000-0000-0000-0000-00000000000${n}`;
const roles = { 1: 'ADMIN', 2: 'FINANCE', 3: 'CASHIER', 4: 'WAREHOUSE', 5: 'QA' };
const db = new PGlite();
try {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create table public.user_roles(id uuid primary key, role text not null);
    insert into public.user_roles values ${Object.entries(roles).map(([n, r]) => `('${uid(n)}','${r}')`).join(',')};
    create function public.has_any_role(allowed_roles text[]) returns boolean language sql stable security definer set search_path to 'public'
      as $$ select auth.uid() is not null and exists(select 1 from public.user_roles u where u.id = auth.uid() and u.role = any(allowed_roles)) $$;
    create table public.hnm_salary_scales(id serial, job_title text, base_salary numeric);
    create table public.hnm_supplier_payments(id serial, supplier_name text, amount numeric);
    create table public.supplier_payments(id serial, amount numeric);
    create table public.supplier_debts(id serial, amount numeric);
    create table public.supplier_debt_payments(id serial, amount numeric);
    create table public.hnm_supplier_contracts(id serial, contract_unit_price numeric);
    create table public.hnm_supplier_price_positions(id serial, price numeric);
    create table public.staff(id serial, staff_code text, full_name text, position text, status text, bank_account text, base_salary numeric);
    create table public.hnm_staff_profiles(id serial, employee_code text, full_name text, base_salary numeric);
    do $p$ declare t text; begin
      for t in select unnest(array['hnm_salary_scales','hnm_supplier_payments','supplier_payments','supplier_debts','supplier_debt_payments','hnm_supplier_contracts','hnm_supplier_price_positions','staff','hnm_staff_profiles']) loop
        execute format('alter table public.%I enable row level security', t);
        execute format('insert into public.%I default values', t);
      end loop;
    end $p$;
    -- Policy cũ như production: đọc mở cho mọi người đăng nhập + một policy theo vai.
    create policy rbac_salary_scales_read on public.hnm_salary_scales for select to authenticated using (true);
    create policy role_read on public.hnm_salary_scales for select to authenticated using (public.has_any_role(ARRAY['ADMIN','FINANCE']));
    create policy rbac_hnm_supplier_payments_read on public.hnm_supplier_payments for select to authenticated using (true);
    create policy role_read on public.hnm_supplier_payments for select to authenticated using (public.has_any_role(ARRAY['ADMIN','FINANCE']));
    create policy "Allow authenticated read" on public.supplier_payments for select to authenticated using (true);
    create policy "Allow authenticated insert" on public.supplier_payments for insert to authenticated with check (true);
    create policy role_read on public.supplier_payments for select to authenticated using (public.has_any_role(ARRAY['ADMIN','FINANCE']));
    create policy "Enable read access for authenticated users" on public.supplier_debts for select to authenticated using (true);
    create policy role_read on public.supplier_debts for select to authenticated using (public.has_any_role(ARRAY['ADMIN']));
    create policy "Allow read for authenticated" on public.supplier_debt_payments for select to authenticated using (true);
    create policy "Enable read access for auth" on public.supplier_debt_payments for select to authenticated using (true);
    create policy role_read on public.supplier_debt_payments for select to authenticated using (public.has_any_role(ARRAY['ADMIN','FINANCE']));
    create policy p_read_supplier_contracts on public.hnm_supplier_contracts for select to authenticated using (auth.uid() is not null);
    create policy rbac_hnm_supplier_price_pos_read on public.hnm_supplier_price_positions for select to authenticated using (true);
    create policy role_read on public.hnm_supplier_price_positions for select to authenticated using (public.has_any_role(ARRAY['ADMIN','FINANCE','WAREHOUSE']));
    create policy open_read on public.staff for select to authenticated using (true);
    create policy open_read on public.hnm_staff_profiles for select to authenticated using (true);
    grant usage on schema auth, public to authenticated;
    grant select, insert on all tables in schema public to authenticated;
    grant execute on all functions in schema public to authenticated;
  `);
  await db.exec(await readFile('supabase/migrations/20261216070000_restrict_payroll_staff_supplier_read.sql', 'utf8'));
  await db.exec('set role authenticated');
  const as = (n) => db.exec(`select set_config('test.uid','${n ? uid(n) : ''}',false)`);
  const count = async (t) => (await db.query(`select count(*)::int c from public.${t}`)).rows[0].c;

  const finance = ['hnm_salary_scales', 'hnm_supplier_payments', 'supplier_payments', 'supplier_debts', 'supplier_debt_payments'];
  for (const n of [1, 2]) { await as(n); for (const t of finance) assert.equal(await count(t), 1, `${roles[n]} đọc ${t}`); }
  for (const n of [3, 4, 5, 0]) { await as(n); for (const t of finance) assert.equal(await count(t), 0, `${roles[n] ?? 'anon'} KHÔNG đọc ${t}`); }

  // hợp đồng nhà cung cấp: kho đọc được (mặc định), thu ngân/QA không
  for (const n of [1, 2, 4]) { await as(n); assert.equal(await count('hnm_supplier_contracts'), 1); }
  for (const n of [3, 5, 0]) { await as(n); assert.equal(await count('hnm_supplier_contracts'), 0); }
  // vị thế giá: chỉ còn policy theo vai
  await as(4); assert.equal(await count('hnm_supplier_price_positions'), 1);
  await as(3); assert.equal(await count('hnm_supplier_price_positions'), 0);

  // không ai tự ghi thanh toán nữa
  await as(3);
  await assert.rejects(() => db.exec('insert into public.supplier_payments(amount) values (1)'));

  // cột nhạy cảm
  await as(3);
  assert.equal((await db.query('select staff_code, full_name from public.staff')).rows.length, 1);
  await assert.rejects(() => db.query('select bank_account from public.staff'), /permission denied/);
  await assert.rejects(() => db.query('select * from public.staff'), /permission denied/);
  assert.equal((await db.query('select employee_code, full_name from public.hnm_staff_profiles')).rows.length, 1);
  await assert.rejects(() => db.query('select base_salary from public.hnm_staff_profiles'), /permission denied/);
  console.log('Lương/nhân sự/NCC: vai tài chính đọc được; thu ngân/kho/QA/chưa đăng nhập bị chặn; kho đọc hợp đồng NCC; cột lương và ngân hàng bị khoá.');
} finally {
  await db.close();
}
