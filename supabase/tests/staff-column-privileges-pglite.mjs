// Kiểm thử migration 20261213150000_staff_sensitive_column_privileges trên PGlite.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const as = (role, appRole = 'ADMIN') => db.exec(`reset role; select set_config('test.role', '${appRole}', false), set_config('test.uid', '00000000-0000-0000-0000-0000000000aa', false); set role ${role}`);
const denied = (sql) => assert.rejects(() => db.query(sql), /permission denied/);

try {
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create function public.has_any_role(r text[]) returns boolean language sql stable as $$
      select auth.uid() is not null and current_setting('test.role', true) = any(r) $$;
    grant usage on schema auth to authenticated, anon;
    grant execute on all functions in schema auth to authenticated, anon;
    create table public.staff (id uuid primary key default gen_random_uuid(), staff_code text unique, full_name text,
      position varchar, department varchar, job_title varchar, status varchar, role varchar, position_code varchar,
      created_at timestamptz default now(), updated_at timestamptz default now(),
      base_salary numeric default 0, net_income numeric default 0, agree_income numeric default 0, allowances numeric default 0,
      ot_total_amount numeric default 0, ot_hour_1 numeric, work_days numeric, payment_status text,
      bank_account varchar, bank_owner_name text, bhxh_amount numeric, bhyt_amount numeric, bhtn_amount numeric, insurance numeric,
      tax_code text, id_number text, phone varchar, email varchar, hire_date date);
    create table public.hnm_staff_profiles (id uuid primary key default gen_random_uuid(), employee_code varchar, full_name varchar,
      department varchar, job_title varchar, base_salary numeric, status varchar, created_at timestamptz default now(),
      updated_at timestamptz default now(), role varchar, user_id uuid, skill_qualification_level int, health_cert_expiry date);
    alter table public.staff enable row level security;
    alter table public.hnm_staff_profiles enable row level security;
    -- Giống production: ai đăng nhập cũng đọc/ghi được dòng (RLS không lọc cột).
    create policy r on public.staff for all to authenticated using (true) with check (true);
    create policy r on public.hnm_staff_profiles for all to authenticated using (true) with check (true);
    grant usage on schema public to authenticated, anon, service_role;
    grant all on all tables in schema public to service_role;
    grant select, insert, update, delete on all tables in schema public to authenticated;
    insert into public.staff (staff_code, full_name, position, status, base_salary, net_income, bank_account, tax_code, id_number, phone)
      values ('S1', 'An', 'Bếp', 'Active', 9000000, 8000000, '123', 'MST1', '0010', '090');
    insert into public.hnm_staff_profiles (employee_code, full_name, job_title, base_salary, status) values ('S1', 'An', 'Bếp', 9000000, 'Active');
    create function public.fn_payroll_probe() returns numeric language sql security definer set search_path = public, pg_temp
      as $$ select sum(base_salary) from public.hnm_staff_profiles $$;
    grant execute on function public.fn_payroll_probe() to authenticated;
  `);

  const sql = await readFile('supabase/migrations/20261213150000_staff_sensitive_column_privileges.sql', 'utf8');
  await db.exec(sql);
  await db.exec(sql); // chạy lặp không lỗi
  // Migration 20261213160000 thêm cột `insurance` vào danh sách cho phép của fn_upsert_staff.
  const sql2 = await readFile('supabase/migrations/20261213160000_fn_upsert_staff_allow_insurance.sql', 'utf8');
  await db.exec(sql2);
  await db.exec(sql2);

  // 1. Cột an toàn vẫn đọc được
  await as('authenticated');
  let r = (await db.query(`select staff_code, full_name, position, status, department, job_title, role, position_code from public.staff`)).rows;
  assert.equal(r.length, 1);
  r = (await db.query(`select id, employee_code, full_name, department, job_title, status, role, user_id, skill_qualification_level, health_cert_expiry from public.hnm_staff_profiles`)).rows;
  assert.equal(r.length, 1);

  // 2. Cột nhạy cảm và select * bị từ chối
  for (const col of ['base_salary', 'net_income', 'agree_income', 'allowances', 'ot_total_amount', 'bank_account', 'tax_code', 'id_number', 'phone', 'email', 'hire_date']) {
    await denied(`select ${col} from public.staff`);
  }
  await denied(`select * from public.staff`);
  await denied(`select base_salary from public.hnm_staff_profiles`);
  await denied(`select * from public.hnm_staff_profiles`);
  // Lọc theo cột cấm cũng là đọc → bị từ chối (không dò được qua where).
  await denied(`select staff_code from public.staff where net_income > 0`);

  // 3. Upsert trực tiếp có cột lương bị từ chối (đòi SELECT cột qua excluded) → phải dùng fn_upsert_staff
  await denied(`insert into public.staff (staff_code, full_name, net_income) values ('S2', 'B', 50)
      on conflict (staff_code) do update set net_income = excluded.net_income`);
  const rows = (v) => `select public.fn_upsert_staff('${JSON.stringify(v)}'::jsonb) n`;
  // 3a. ADMIN nhập qua hàm: chèn mới + cập nhật khi trùng, kể cả cột lương; chạy lặp cùng kết quả
  await as('authenticated', 'ADMIN');
  const batch = [
    { staff_code: 'S2', full_name: 'Bình', position: 'Kho', status: 'Active', payment_status: 'Paid', agree_income: 10, work_days: 20, ot_hour_1: 2, ot_total_amount: 30, allowances: 40, net_income: 50 },
    { staff_code: 'S1', bank_account: '999', bank_owner_name: 'An' },
  ];
  assert.equal(Number((await db.query(rows(batch))).rows[0].n), 2);
  assert.equal(Number((await db.query(rows(batch))).rows[0].n), 2);
  await db.query(rows([{ staff_code: 'S2', full_name: 'Bình 2', net_income: 55 }]));
  await as('service_role');
  const s2 = (await db.query(`select full_name, net_income n, allowances a from public.staff where staff_code = 'S2'`)).rows[0];
  assert.deepEqual([s2.full_name, Number(s2.n), Number(s2.a)], ['Bình 2', 55, 40]);
  assert.equal((await db.query(`select bank_account b from public.staff where staff_code = 'S1'`)).rows[0].b, '999');
  assert.equal(Number((await db.query(`select count(*) c from public.staff`)).rows[0].c), 2);
  // 3b. Vai trò không được phép, cột lạ, sai dạng → bị từ chối
  await as('authenticated', 'CASHIER');
  await assert.rejects(() => db.query(rows(batch)), /Không đủ quyền/);
  await as('authenticated', 'ADMIN');
  await db.query(rows([{ staff_code: 'S1', bhxh_amount: 1, bhyt_amount: 2, bhtn_amount: 3, insurance: 6 }]));
  await as('service_role');
  assert.equal(Number((await db.query(`select insurance i from public.staff where staff_code = 'S1'`)).rows[0].i), 6);
  await as('authenticated', 'ADMIN');
  await denied(`select insurance from public.staff`);
  await assert.rejects(() => db.query(rows([{ staff_code: 'S9', insurance_amount: 1 }])), /Cột không được phép: insurance_amount/);
  await assert.rejects(() => db.query(rows([{ full_name: 'thiếu mã' }])), /staff_code/);
  await assert.rejects(() => db.query(`select public.fn_upsert_staff('{"a":1}'::jsonb)`), /mảng JSON/);
  await as('anon');
  await assert.rejects(() => db.query(rows(batch)), /permission denied/);

  // 4. service_role đọc đủ; hàm SECURITY DEFINER vẫn đọc lương cho người gọi hợp lệ
  await as('service_role');
  assert.equal(Number((await db.query(`select base_salary b from public.staff where staff_code = 'S1'`)).rows[0].b), 9000000);
  await as('authenticated');
  assert.equal(Number((await db.query(`select public.fn_payroll_probe() v`)).rows[0].v), 9000000);

  // 5. anon không đọc được gì
  await as('anon');
  await denied(`select staff_code from public.staff`);
  await denied(`select employee_code from public.hnm_staff_profiles`);

  // 6. Cột thêm mới sau này mặc định không đọc được
  await db.exec(`reset role; alter table public.staff add column new_secret numeric; alter table public.hnm_staff_profiles add column new_secret numeric`);
  await as('authenticated');
  await denied(`select new_secret from public.staff`);
  await denied(`select new_secret from public.hnm_staff_profiles`);

  console.log('staff-column-privileges: đạt');
} finally {
  await db.close();
}
