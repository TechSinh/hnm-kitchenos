import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('FINANCE đọc nguồn lương và sửa bậc lương mà VIEWER không được ghi', async () => {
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
      create table public.hnm_staff_profiles(id int primary key);
      create table public.hnm_attendance(id int primary key);
      create table public.hnm_salary_scales(id int primary key, salary numeric);
      alter table public.hnm_staff_profiles enable row level security;
      alter table public.hnm_attendance enable row level security;
      alter table public.hnm_salary_scales enable row level security;
      insert into public.hnm_staff_profiles values (1);
      insert into public.hnm_attendance values (1);
      insert into public.hnm_salary_scales values (1,100);
    `);
    const migration = await readFile('supabase/migrations/20261109050000_finance_payroll_dependencies.sql', 'utf8');
    await db.exec(migration);
    await db.exec(migration);
    await db.exec("select set_config('test.role','FINANCE',false); set role authenticated");
    for (const table of ['hnm_staff_profiles', 'hnm_attendance', 'hnm_salary_scales']) {
      assert.equal((await db.query(`select count(*)::int as n from public.${table}`)).rows[0].n, 1);
    }
    await db.exec('insert into public.hnm_salary_scales values (2,200); update public.hnm_salary_scales set salary=300 where id=2');
    assert.equal(Number((await db.query('select salary from public.hnm_salary_scales where id=2')).rows[0].salary), 300);
    await assert.rejects(() => db.exec('insert into public.hnm_staff_profiles values (2)'), /permission denied/);
    await db.exec("select set_config('test.role','VIEWER',false)");
    assert.equal((await db.query('select count(*)::int as n from public.hnm_salary_scales')).rows[0].n, 0);
    await assert.rejects(() => db.exec('insert into public.hnm_salary_scales values (3,100)'), /row-level security/);
  } finally {
    await db.close();
  }
});
