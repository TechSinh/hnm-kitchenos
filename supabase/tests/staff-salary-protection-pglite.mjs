// Kiểm thử migration 20261213140000_staff_salary_write_protection trên PGlite.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const as = async (role, uid = '00000000-0000-0000-0000-0000000000aa') => {
  await db.exec(`reset role; select set_config('test.role', '${role}', false), set_config('test.uid', '${uid}', false); set role authenticated`);
};
try {
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create schema auth;
    -- auth.uid(): null khi test.uid rỗng (giả lập service_role / SQL Editor).
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create function public.has_any_role(r text[]) returns boolean language sql stable as $$
      select auth.uid() is not null and current_setting('test.role', true) = any(r) $$;

    create table public.user_roles (user_id uuid, role text);
    alter table public.user_roles add constraint user_roles_role_check check (role = any (array['ADMIN','MANAGER']::text[]));

    create table public.staff (staff_code text primary key, full_name text,
      base_salary numeric default 0, net_income numeric default 0, agree_income numeric default 0,
      allowances numeric default 0, ot_total_amount numeric default 0);
    create table public.hnm_staff_profiles (id uuid primary key default gen_random_uuid(), full_name text);
    create table public.hnm_payroll (id uuid primary key default gen_random_uuid(), amount numeric);
    alter table public.staff enable row level security;
    alter table public.hnm_staff_profiles enable row level security;
    alter table public.hnm_payroll enable row level security;
    grant usage on schema auth, public to authenticated;
    grant execute on all functions in schema auth, public to authenticated;
    grant select, insert, update, delete on all tables in schema public to authenticated;
    -- Policy cũ giống production: MANAGER ghi tự do staff và hnm_payroll.
    create policy rbac_staff_write on public.staff for all to authenticated
      using (public.has_any_role(array['ADMIN','MANAGER'])) with check (public.has_any_role(array['ADMIN','MANAGER']));
    create policy rbac_payroll_finance_admin on public.hnm_payroll for all to authenticated
      using (public.has_any_role(array['ADMIN','MANAGER'])) with check (public.has_any_role(array['ADMIN','MANAGER']));
  `);

  const sql = await readFile('supabase/migrations/20261213140000_staff_salary_write_protection.sql', 'utf8');
  await db.exec(sql);
  await db.exec(sql); // chạy lặp không lỗi

  // 1. Role HR_MANAGER được chấp nhận, role lạ vẫn bị từ chối
  await db.exec(`insert into public.user_roles values (gen_random_uuid(), 'HR_MANAGER')`);
  await assert.rejects(() => db.query(`insert into public.user_roles values (gen_random_uuid(), 'KHONG_CO')`), /user_roles_role_check/);

  // 2. Service/SQL Editor (không có auth.uid) ghi lương được
  await db.exec(`select set_config('test.uid', '', false); insert into public.staff (staff_code, full_name, net_income) values ('S0','Bảo trì',100)`);
  assert.equal(Number((await db.query(`select net_income n from public.staff where staff_code='S0'`)).rows[0].n), 100);

  // 3. ADMIN ghi lương được
  await as('ADMIN');
  await db.exec(`insert into public.staff (staff_code, full_name, net_income, base_salary) values ('S1','A',900,500)`);
  await db.exec(`update public.staff set allowances = 70 where staff_code = 'S1'`);
  let r = (await db.query(`select net_income n, base_salary b, allowances a from public.staff where staff_code='S1'`)).rows[0];
  assert.deepEqual([Number(r.n), Number(r.b), Number(r.a)], [900, 500, 70]);

  // 4. MANAGER: sửa tên được, lương bị giữ nguyên; tạo mới thì lương về 0
  await as('MANAGER');
  await db.exec(`update public.staff set full_name = 'A đổi tên', net_income = 99999, ot_total_amount = 5 where staff_code = 'S1'`);
  r = (await db.query(`select full_name f, net_income n, ot_total_amount o from public.staff where staff_code='S1'`)).rows[0];
  assert.equal(r.f, 'A đổi tên');
  assert.deepEqual([Number(r.n), Number(r.o)], [900, 0]);
  await db.exec(`insert into public.staff (staff_code, full_name, net_income, allowances) values ('S2','B',7777,10)`);
  r = (await db.query(`select net_income n, allowances a from public.staff where staff_code='S2'`)).rows[0];
  assert.deepEqual([Number(r.n), Number(r.a)], [0, 0]);

  // 5. HR_MANAGER: được ghi hồ sơ (qua policy riêng), lương vẫn không đổi được
  await as('HR_MANAGER');
  await db.exec(`insert into public.staff (staff_code, full_name, net_income) values ('S3','C',5000)`);
  await db.exec(`update public.staff set full_name = 'C2', agree_income = 123 where staff_code = 'S3'`);
  r = (await db.query(`select full_name f, net_income n, agree_income g from public.staff where staff_code='S3'`)).rows[0];
  assert.equal(r.f, 'C2');
  assert.deepEqual([Number(r.n), Number(r.g)], [0, 0]);
  await db.exec(`insert into public.hnm_staff_profiles (full_name) values ('Hồ sơ HR')`);

  // 6. Người không có vai trò liên quan không ghi được hồ sơ
  await as('VIEWER');
  await assert.rejects(() => db.query(`insert into public.staff (staff_code, full_name) values ('S9','X')`), /row-level security/);

  // 7. hnm_payroll: MANAGER đọc được nhưng không ghi được; FINANCE ghi được
  await as('FINANCE');
  await db.exec(`insert into public.hnm_payroll (amount) values (1000)`);
  await as('MANAGER');
  assert.equal((await db.query(`select count(*)::int n from public.hnm_payroll`)).rows[0].n, 1);
  await assert.rejects(() => db.query(`insert into public.hnm_payroll (amount) values (5)`), /row-level security/);
  await db.exec(`update public.hnm_payroll set amount = 1`); // policy lọc hết dòng: 0 dòng bị sửa, không lỗi
  await db.exec(`reset role`);
  assert.equal(Number((await db.query(`select amount a from public.hnm_payroll`)).rows[0].a), 1000);

  console.log('Staff salary protection (PGlite): HR_MANAGER, trigger giữ cột lương, policy HR, hnm_payroll bỏ MANAGER ghi, chạy lặp đạt.');
} finally {
  await db.close();
}
